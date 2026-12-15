import { Bot, InlineKeyboard, InputFile, webhookCallback, type Context } from "grammy";
import {
  buildFillFromLesson,
  buildFillQuestion,
  buildMcFromLesson,
  buildMcQuestion,
  isFillCorrect,
  normalizeAnswer,
} from "./lib/exercises.js";
import { extractMeta, formatHelp, formatLeaderboard, formatThemePost, formatWeakWords, themeContextForCoach } from "./lib/format.js";
import {
  coachReply,
  formatTopicPack,
  geminiErrorHint,
  generateTopPhrases,
  transcribePolishAudio,
} from "./lib/gemini.js";
import { formatLesson, formatModeHelp, getLesson, lessonContextForCoach } from "./lib/lessons.js";
import {
  addScore,
  advanceLesson,
  getGroupChatId,
  getOrCreateProfile,
  getUserProfile,
  leaderboard,
  listWeakWords,
  peekPendingFill,
  rememberGroupChatId,
  saveWeakWord,
  setLessonProgress,
  setPendingFill,
  setUserMode,
  takePendingFill,
  type UserMode,
} from "./lib/store.js";
import { themeForDate } from "./lib/topics.js";
import {
  buildThemeNarration,
  synthesizePolishMp3,
  textForSpeech,
  voiceRepliesEnabled,
} from "./lib/tts.js";

type ReplyCtx = {
  reply: (text: string) => Promise<unknown>;
  replyWithAudio: (
    audio: InputFile,
    other?: { title?: string; performer?: string; caption?: string },
  ) => Promise<unknown>;
};

function botUsername(): string {
  return process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "") || "PanPrzepraszamBot";
}

/** Deep-link button into private chat with the bot. */
function dmKeyboard(startPayload: string, label = "➡️ Odpowiedz w DM"): InlineKeyboard {
  const safe = startPayload.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "ask";
  return new InlineKeyboard().url(label, `https://t.me/${botUsername()}?start=${safe}`);
}

async function replyTextAndVoice(ctx: ReplyCtx, text: string): Promise<void> {
  await ctx.reply(text);
  if (!voiceRepliesEnabled()) return;
  const spoken = textForSpeech(text);
  if (!spoken) return;
  try {
    const mp3 = await synthesizePolishMp3(spoken);
    await ctx.replyWithAudio(new InputFile(mp3, "odpowiedz.mp3"), {
      title: "Pan Przepraszam",
      performer: "Pan Przepraszam",
      caption: "🎧 Wymowa odpowiedzi",
    });
  } catch (error) {
    console.error("voice duplicate failed", error);
  }
}

function displayName(ctx: {
  from?: { id: number; first_name?: string; last_name?: string; username?: string };
}): { userId: string; name: string } {
  const from = ctx.from;
  if (!from) return { userId: "0", name: "Uczestnik" };
  const name =
    [from.first_name, from.last_name].filter(Boolean).join(" ").trim() ||
    from.username ||
    String(from.id);
  return { userId: String(from.id), name };
}

function isGroup(chatType: string | undefined): boolean {
  return chatType === "group" || chatType === "supergroup";
}

function isGroupCommand(ctx: Context): boolean {
  const entities = ctx.message?.entities ?? [];
  return entities.some((e) => e.type === "bot_command" && e.offset === 0);
}

async function redirectToDm(ctx: Context, reason: string, startPayload = "ask"): Promise<void> {
  await ctx.reply(
    `${reason}\n\nW grupie rozmawiacie między sobą.\nĆwiczenia i poprawki — w DM.`,
    { reply_markup: dmKeyboard(startPayload, "➡️ Otwórz czat z botem") },
  );
}

async function downloadTelegramFile(ctx: Context, fileId: string): Promise<Buffer> {
  const file = await ctx.api.getFile(fileId);
  if (!file.file_path) throw new Error("Telegram file_path missing");
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN missing");
  const url = `https://api.telegram.org/file/bot${token}/${file.file_path}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download failed HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function runCoachTurn(
  ctx: Context,
  userMessage: string,
  opts?: { heardLabel?: string },
): Promise<void> {
  const chatType = ctx.chat?.type ?? "private";
  if (isGroup(chatType) && ctx.chat?.id) {
    await rememberGroupChatId(ctx.chat.id);
  }

  const { userId, name } = displayName(ctx);
  const where = chatType === "private" ? "private DM" : "group chat";
  const profile = await getUserProfile(userId);

  if (opts?.heardLabel) {
    await ctx.reply(opts.heardLabel);
  }

  const modeContext =
    profile?.mode === "solo"
      ? lessonContextForCoach(profile.lessonId)
      : "Learner mode: group club — use today's theme; help after group discussion.";

  const raw = await coachReply({
    userMessage,
    context: [
      themeContextForCoach(),
      modeContext,
      `Chat: ${where}. Learner: ${name} (id=${userId}).`,
      "Learner may write in Polish or Russian language. Always understand both.",
      "Reply mainly in Polish (A2). Short gloss in Russian language in parentheses is OK.",
      "Never mention РФ / Russia / Russian Federation or politics; no nationality assumptions.",
      "Soft-correct into a better Polish sentence. Keep it short (max ~8 lines).",
      "If they ask what they didn't understand after group talk, explain simply in Polish + short RU-language gloss.",
    ].join("\n"),
  });
  const meta = extractMeta(raw);
  for (const w of meta.weak) {
    await saveWeakWord({ userId, pl: w.pl, gloss: w.gloss });
  }
  if (meta.award) {
    await addScore({ userId, displayName: name, points: 1 });
  }
  await replyTextAndVoice(ctx, meta.clean || "Napisz proszę jeszcze raz po polsku 🙂");
}

async function sendMcInDm(ctx: Context, preferLesson = false): Promise<void> {
  const { userId, name } = displayName(ctx);
  let q = buildMcQuestion();
  if (preferLesson) {
    const profile = await getOrCreateProfile(userId, name);
    const lesson = getLesson(profile.lessonId);
    if (lesson) q = buildMcFromLesson(lesson);
  } else {
    const profile = await getUserProfile(userId);
    if (profile?.mode === "solo") {
      const lesson = getLesson(profile.lessonId);
      if (lesson) q = buildMcFromLesson(lesson);
    }
  }
  const kb = new InlineKeyboard();
  q.options.forEach((opt, i) => {
    kb.text(`${"ABC"[i]}. ${opt.slice(0, 40)}`, `mc:${q.correctIndex}:${i}`).row();
  });
  await ctx.reply(q.prompt + "\n\nWybierz przycisk 👇", { reply_markup: kb });
}

async function sendFillInDm(ctx: Context, preferLesson = false): Promise<void> {
  const { userId, name } = displayName(ctx);
  let fill = buildFillQuestion();
  if (preferLesson) {
    const profile = await getOrCreateProfile(userId, name);
    const lesson = getLesson(profile.lessonId);
    if (lesson) fill = buildFillFromLesson(lesson);
  } else {
    const profile = await getUserProfile(userId);
    if (profile?.mode === "solo") {
      const lesson = getLesson(profile.lessonId);
      if (lesson) fill = buildFillFromLesson(lesson);
    }
  }
  await setPendingFill(ctx.chat!.id, userId, {
    expected: fill.expected,
    accepted: fill.accepted,
    hintRu: fill.hintRu,
  });
  await ctx.reply(fill.prompt);
}

function modeKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("👤 Indywidualny", "mode:solo")
    .text("👥 Grupowy", "mode:group");
}

async function sendLessonCard(ctx: Context, lessonId: number): Promise<void> {
  const lesson = getLesson(lessonId);
  if (!lesson) {
    await ctx.reply("Nie ma takiej lekcji. Użyj /lekcja 1 … /lekcja 20");
    return;
  }
  await ctx.reply(formatLesson(lesson));
}

export function createBot(token: string): Bot {
  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    const payload = (ctx.match ?? "").toString().trim().toLowerCase();
    const { userId, name } = displayName(ctx);

    if (payload === "quiz" || payload === "cwiczenie") {
      await ctx.reply("🎯 Quiz w DM — odpowiadaj tutaj (nie spoilujemy grupy).");
      await sendMcInDm(ctx);
      return;
    }
    if (payload === "pisz" || payload === "slowo") {
      await ctx.reply("✍️ Ćwiczenie «jedno słowo» — tylko w DM.");
      await sendFillInDm(ctx);
      return;
    }
    if (payload === "ask" || payload === "pomoc_dm") {
      await ctx.reply(
        [
          "Możesz zapytać po rosyjsku, o co chodziło w grupie.",
          "Odpowiem po polsku (krótki tłumaczenie w nawiasie).",
          "Możesz też wysłać voice.",
          "",
          "Albo: /quiz · /pisz · /lekcja · /frazy …",
        ].join("\n"),
      );
      return;
    }
    if (payload === "tema") {
      await ctx.reply(formatThemePost("full"));
      return;
    }
    if (payload === "solo" || payload === "group") {
      const mode = payload as UserMode;
      await setUserMode(userId, mode, name);
      await ctx.reply(`OK — tryb: ${mode === "solo" ? "indywidualny" : "grupowy"}.\n\n${formatModeHelp(mode)}`);
      if (mode === "solo") {
        const profile = await getOrCreateProfile(userId, name);
        await sendLessonCard(ctx, profile.lessonId);
      }
      return;
    }

    const profile = await getUserProfile(userId);
    if (!profile) {
      await ctx.reply(
        [
          "Cześć! Jestem Pan Przepraszam — klub polski A1–A2.",
          "",
          "Wybierz tryb nauki:",
          "👤 Indywidualny — własny kurs 20 lekcji w DM",
          "👥 Grupowy — wspólne zadania w grupie, odpowiedzi w DM",
        ].join("\n"),
        { reply_markup: modeKeyboard() },
      );
      return;
    }

    await ctx.reply(
      [
        `Cześć, ${name}!`,
        `Twój tryb: ${profile.mode === "solo" ? "👤 indywidualny (lekcja " + profile.lessonId + "/20)" : "👥 grupowy"}`,
        "",
        formatModeHelp(profile.mode),
        "",
        "Zmiana trybu: /tryb",
      ].join("\n"),
    );
  });

  bot.command(["tryb", "mode"], async (ctx) => {
    if (isGroup(ctx.chat?.type)) {
      await ctx.reply("Tryb ustawiasz w DM.", {
        reply_markup: dmKeyboard("ask", "➡️ Otwórz DM i /tryb"),
      });
      return;
    }
    const profile = await getUserProfile(displayName(ctx).userId);
    await ctx.reply(
      [
        "Wybierz tryb:",
        profile
          ? `Teraz: ${profile.mode === "solo" ? "👤 indywidualny" : "👥 grupowy"}`
          : "Jeszcze nie wybrano.",
      ].join("\n"),
      { reply_markup: modeKeyboard() },
    );
  });

  bot.command(["lekcja", "lesson"], async (ctx) => {
    if (isGroup(ctx.chat?.type)) {
      await redirectToDm(ctx, "Lekcje indywidualne są w DM.", "solo");
      return;
    }
    const { userId, name } = displayName(ctx);
    await setUserMode(userId, "solo", name);
    const arg = (ctx.match ?? "").toString().trim();
    let lessonId = Number(arg);
    if (!arg || Number.isNaN(lessonId)) {
      const profile = await getOrCreateProfile(userId, name);
      lessonId = profile.lessonId;
    } else {
      await setLessonProgress(userId, lessonId, name);
    }
    await sendLessonCard(ctx, lessonId);
  });

  bot.command(["dalej", "next"], async (ctx) => {
    if (isGroup(ctx.chat?.type)) {
      await redirectToDm(ctx, "Postęp lekcji jest w DM.", "solo");
      return;
    }
    const { userId, name } = displayName(ctx);
    await setUserMode(userId, "solo", name);
    const before = await getOrCreateProfile(userId, name);
    if (before.lessonId >= 20) {
      await ctx.reply("🎉 Jesteś na ostatniej lekcji — powtórz /cwicz albo wróć: /lekcja 1");
      await sendLessonCard(ctx, 20);
      return;
    }
    const profile = await advanceLesson(userId, name);
    if (profile.lessonId === 20) {
      await ctx.reply("🎉 Ostatnia lekcja tracku!");
    }
    await sendLessonCard(ctx, profile.lessonId);
  });

  bot.command(["cwicz", "trening"], async (ctx) => {
    if (isGroup(ctx.chat?.type)) {
      await redirectToDm(ctx, "Trening lekcji — w DM.", "solo");
      return;
    }
    const { userId, name } = displayName(ctx);
    await setUserMode(userId, "solo", name);
    const profile = await getOrCreateProfile(userId, name);
    const lesson = getLesson(profile.lessonId) ?? getLesson(1)!;
    await ctx.reply(
      [
        `🏋️ Trening do lekcji ${lesson.id}: ${lesson.titlePl}`,
        lesson.practiceRu,
        "",
        "1) Quiz z przyciskami (z tej lekcji)",
        "2) Potem /pisz — jedno słowo z lekcji",
      ].join("\n"),
    );
    await sendMcInDm(ctx, true);
  });

  bot.command("pomoc", async (ctx) => {
    const { userId, name } = displayName(ctx);
    const profile = await getOrCreateProfile(userId, name);
    await ctx.reply(`${formatModeHelp(profile.mode)}\n\n${formatHelp()}`);
  });

  bot.command("tema", async (ctx) => {
    if (isGroup(ctx.chat?.type) && ctx.chat?.id) {
      await rememberGroupChatId(ctx.chat.id);
    }
    const custom = (ctx.match ?? "").toString().trim();
    if (custom) {
      const waiting = await ctx.reply("📚 Dobieram top 10 zwrotów…");
      try {
        const pack = await generateTopPhrases(custom);
        const text = formatTopicPack(pack);
        if (isGroup(ctx.chat?.type)) {
          await ctx.reply(
            `${text}\n\n💬 Omówcie w grupie.\n📩 Ćwiczenia i pytania do bota — w DM.`,
            { reply_markup: dmKeyboard("ask", "➡️ Pytania / poprawki w DM") },
          );
        } else {
          await ctx.reply(text);
        }
      } catch (error) {
        console.error("topic pack failed", error);
        await ctx.reply(`Nie udało się dobrać fraz.\n${geminiErrorHint(error)}`);
      } finally {
        try {
          await ctx.api.deleteMessage(ctx.chat.id, waiting.message_id);
        } catch {
          /* ignore */
        }
      }
      return;
    }

    const body = formatThemePost("full");
    if (isGroup(ctx.chat?.type)) {
      await ctx.reply(
        [
          body,
          "",
          "💬 Porozmawiajcie o pytaniach w grupie.",
          "📩 Odpowiedzi i poprawki — w prywatnej wiadomości.",
        ].join("\n"),
        {
          reply_markup: new InlineKeyboard()
            .url("➡️ Quiz w DM", `https://t.me/${botUsername()}?start=quiz`)
            .row()
            .url("➡️ Napisz słowo w DM", `https://t.me/${botUsername()}?start=pisz`)
            .row()
            .url("➡️ Zapytaj bota", `https://t.me/${botUsername()}?start=ask`),
        },
      );
      return;
    }
    await ctx.reply(body);
    await ctx.reply("Dalej: /quiz · /pisz · /glos · /frazy <temat>");
  });

  bot.command(["frazy", "phrases"], async (ctx) => {
    if (isGroup(ctx.chat?.type) && ctx.chat?.id) {
      await rememberGroupChatId(ctx.chat.id);
    }
    const topic = (ctx.match ?? "").toString().trim();
    if (!topic) {
      await ctx.reply(
        "Podaj temat po rosyjsku lub polsku.\nPrzykład:\n/frazy в магазине\n/frazy u lekarza",
      );
      return;
    }
    const waiting = await ctx.reply("📚 Dobieram top 10 zwrotów…");
    try {
      const pack = await generateTopPhrases(topic);
      const text = formatTopicPack(pack);
      if (isGroup(ctx.chat?.type)) {
        await ctx.reply(
          `${text}\n\n💬 Omówcie frazy w grupie.\n📩 Ćwiczenia — w DM.`,
          { reply_markup: dmKeyboard("quiz", "➡️ Ćwicz w DM") },
        );
      } else {
        await ctx.reply(text);
      }
    } catch (error) {
      console.error("topic pack failed", error);
      await ctx.reply(`Nie udało się dobrać fraz.\n${geminiErrorHint(error)}`);
    } finally {
      try {
        await ctx.api.deleteMessage(ctx.chat.id, waiting.message_id);
      } catch {
        /* ignore */
      }
    }
  });

  bot.command("glos", async (ctx) => {
    if (isGroup(ctx.chat?.type) && ctx.chat?.id) {
      await rememberGroupChatId(ctx.chat.id);
    }
    const { theme } = themeForDate();
    const waiting = await ctx.reply("🎙 Generuję wymowę…");
    try {
      const script = buildThemeNarration(theme.phrases);
      const mp3 = await synthesizePolishMp3(script);
      await ctx.replyWithAudio(new InputFile(mp3, "wymowa.mp3"), {
        title: `Wymowa — ${theme.titlePl}`,
        performer: "Pan Przepraszam",
        caption: `🎧 ${theme.titlePl}\n${theme.phrases.map((p, i) => `${i + 1}. ${p.pl}`).join("\n")}`,
      });
    } catch (error) {
      console.error("tts failed", error);
      await ctx.reply("Nie udało się wygenerować audio. Spróbuj za chwilę (/glos).");
    } finally {
      try {
        await ctx.api.deleteMessage(ctx.chat.id, waiting.message_id);
      } catch {
        /* ignore */
      }
    }
  });

  bot.command(["quiz", "cwiczenie"], async (ctx) => {
    if (isGroup(ctx.chat?.type) && ctx.chat?.id) {
      await rememberGroupChatId(ctx.chat.id);
    }
    if (isGroup(ctx.chat?.type)) {
      const { theme } = themeForDate();
      await ctx.reply(
        [
          `🎯 Zadanie wspólne: quiz — ${theme.titlePl}`,
          "",
          "Każdy rozwiązuje u siebie w DM (bez spoilowania).",
          "Potem możecie omówić w grupie, a bota spytać o trudne miejsca.",
        ].join("\n"),
        { reply_markup: dmKeyboard("quiz", "➡️ Rozwiąż quiz w DM") },
      );
      return;
    }
    await sendMcInDm(ctx);
  });

  bot.command(["pisz", "slowo"], async (ctx) => {
    if (isGroup(ctx.chat?.type) && ctx.chat?.id) {
      await rememberGroupChatId(ctx.chat.id);
    }
    if (isGroup(ctx.chat?.type)) {
      await ctx.reply(
        [
          "✍️ Zadanie: napisz jedno słowo po polsku.",
          "Odpowiedź tylko w DM — w grupie bez spoilowania.",
        ].join("\n"),
        { reply_markup: dmKeyboard("pisz", "➡️ Napisz słowo w DM") },
      );
      return;
    }
    await sendFillInDm(ctx);
  });

  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;

    if (data === "mode:solo" || data === "mode:group") {
      const mode = data === "mode:solo" ? "solo" : "group";
      const { userId, name } = displayName(ctx);
      if (ctx.chat && isGroup(ctx.chat.type)) {
        await ctx.answerCallbackQuery({ text: "Ustaw tryb w DM" });
        await ctx.reply("Tryb wybierasz w prywatnej wiadomości.", {
          reply_markup: dmKeyboard(mode, "➡️ Wybierz tryb w DM"),
        });
        return;
      }
      await setUserMode(userId, mode, name);
      await ctx.answerCallbackQuery({
        text: mode === "solo" ? "Tryb indywidualny" : "Tryb grupowy",
      });
      await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => undefined);
      await ctx.reply(
        `OK — tryb: ${mode === "solo" ? "👤 indywidualny" : "👥 grupowy"}.\n\n${formatModeHelp(mode)}`,
      );
      if (mode === "solo") {
        const profile = await getOrCreateProfile(userId, name);
        await sendLessonCard(ctx, profile.lessonId);
      }
      return;
    }

    if (!data.startsWith("mc:")) {
      await ctx.answerCallbackQuery();
      return;
    }
    // MC answers only make sense in DM
    if (ctx.chat && isGroup(ctx.chat.type)) {
      await ctx.answerCallbackQuery({ text: "Otwórz quiz w DM" });
      await ctx.reply("Quiz rozwiązujemy w prywatnej wiadomości.", {
        reply_markup: dmKeyboard("quiz"),
      });
      return;
    }

    const parts = data.split(":");
    const correctIndex = Number(parts[1]);
    const chosenIndex = Number(parts[2]);
    if (Number.isNaN(correctIndex) || Number.isNaN(chosenIndex)) {
      await ctx.answerCallbackQuery({ text: "Stare pytanie — wpisz /quiz" });
      return;
    }

    const { userId, name } = displayName(ctx);
    const ok = chosenIndex === correctIndex;
    if (ok) {
      await addScore({ userId, displayName: name, points: 1 });
      await ctx.answerCallbackQuery({ text: "Brawo! +1" });
      await ctx.editMessageReplyMarkup({ reply_markup: undefined }).catch(() => undefined);
      await ctx.reply(
        `✅ Dobrze, ${name}! +1 punkt\nNapisz /pisz — jedno słowo.\nLub /quiz — kolejne pytanie.`,
      );
    } else {
      await ctx.answerCallbackQuery({ text: "Nie tym razem" });
      await ctx.reply(
        `❌ Nie tym razem.\nPoprawna była opcja ${"ABC"[correctIndex]}.\nSpróbuj /quiz lub /pisz.`,
      );
    }
  });

  bot.command("ranking", async (ctx) => {
    const { week, rows } = await leaderboard();
    await ctx.reply(formatLeaderboard(week, rows));
  });

  bot.command("slownik", async (ctx) => {
    if (isGroup(ctx.chat?.type)) {
      await ctx.reply("Słownik działa w DM.", {
        reply_markup: dmKeyboard("ask", "➡️ Otwórz DM"),
      });
      return;
    }
    const { userId } = displayName(ctx);
    const words = await listWeakWords(userId);
    await ctx.reply(formatWeakWords(words));
  });

  bot.on("message:text", async (ctx) => {
    const text = ctx.message.text;
    if (text.startsWith("/")) return;

    const chatType = ctx.chat.type;
    const { userId, name } = displayName(ctx);

    // Group: humans talk to each other; bot only redirects
    if (isGroup(chatType)) {
      if (isGroupCommand(ctx)) return;
      const username = botUsername().toLowerCase();
      const mentioned = text.toLowerCase().includes(`@${username}`);
      const replyToBot = Boolean(ctx.message.reply_to_message?.from?.is_bot);
      if (mentioned || replyToBot) {
        await redirectToDm(
          ctx,
          "Napisz do mnie w DM — poprawię / wyjaśnię.\nW grupie zostawcie rozmowę dla ludzi 🙂",
          "ask",
        );
      }
      return;
    }

    // DM: pending fill-in
    const pending = await peekPendingFill(ctx.chat.id, userId);
    if (pending) {
      const answer = normalizeAnswer(text);
      if (!answer) return;
      await takePendingFill(ctx.chat.id, userId);
      if (
        isFillCorrect(text, {
          id: "pending",
          prompt: "",
          expected: pending.expected,
          accepted: pending.accepted,
          hintRu: pending.hintRu,
        })
      ) {
        await addScore({ userId, displayName: name, points: 1 });
        await ctx.reply(`✅ Tak! «${pending.expected}»\n+1 punkt. Jeszcze? /pisz albo /quiz`);
      } else {
        await saveWeakWord({
          userId,
          pl: pending.expected,
          gloss: pending.hintRu,
        });
        await ctx.reply(
          `❌ Prawie. Szukaliśmy: «${pending.expected}»\n(${pending.hintRu})\nSpróbuj /pisz ponownie.`,
        );
      }
      return;
    }

    try {
      await runCoachTurn(ctx, text);
    } catch (error) {
      console.error("coach failed", error);
      await ctx.reply(
        `Chwilowo nie mogę połączyć się z modelem.\n${geminiErrorHint(error)}`,
      );
    }
  });

  bot.on(["message:voice", "message:audio"], async (ctx) => {
    if (isGroup(ctx.chat.type)) {
      await redirectToDm(
        ctx,
        "Voice do poprawy wyślij w DM.\nW grupie możecie omawiać temat między sobą.",
        "ask",
      );
      return;
    }

    const voice = ctx.message.voice;
    const audio = ctx.message.audio;
    const fileId = voice?.file_id ?? audio?.file_id;
    if (!fileId) return;

    const waiting = await ctx.reply("🎤 Słucham…");
    try {
      const bytes = await downloadTelegramFile(ctx, fileId);
      const mimeType = audio?.mime_type || "audio/ogg";
      const transcript = await transcribePolishAudio({ bytes, mimeType });
      if (!transcript) {
        await ctx.reply("Nie dosłyszałem. Nagraj jeszcze raz wyraźniej.");
        return;
      }
      await runCoachTurn(ctx, transcript, {
        heardLabel: `Usłyszałem: «${transcript}»`,
      });
    } catch (error) {
      console.error("voice message failed", error);
      await ctx.reply(`Nie udało się rozpoznać głosu.\n${geminiErrorHint(error)}`);
    } finally {
      try {
        await ctx.api.deleteMessage(ctx.chat.id, waiting.message_id);
      } catch {
        /* ignore */
      }
    }
  });

  bot.catch((err) => {
    console.error("bot error", err);
  });

  return bot;
}

export function createWebhookCallback(bot: Bot) {
  return webhookCallback(bot, "http");
}

export async function broadcastToGroup(bot: Bot, text: string): Promise<void> {
  const chatId = await getGroupChatId();
  if (chatId == null) {
    console.warn("No group chat id yet — skip broadcast");
    return;
  }
  const username = botUsername();
  await bot.api.sendMessage(
    chatId,
    `${text}\n\n📩 Ćwiczenia i poprawki — w DM.`,
    {
      reply_markup: {
        inline_keyboard: [
          [{ text: "➡️ Quiz w DM", url: `https://t.me/${username}?start=quiz` }],
          [{ text: "➡️ Zapytaj bota", url: `https://t.me/${username}?start=ask` }],
        ],
      },
    },
  );
}
