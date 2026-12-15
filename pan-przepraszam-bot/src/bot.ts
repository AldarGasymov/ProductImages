import { Bot, InlineKeyboard, InputFile, webhookCallback, type Context } from "grammy";
import {
  buildFillQuestion,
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
import {
  addScore,
  getGroupChatId,
  leaderboard,
  listWeakWords,
  peekPendingFill,
  rememberGroupChatId,
  saveWeakWord,
  setPendingFill,
  takePendingFill,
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

function shouldHandleGroupMessage(ctx: Context): boolean {
  const msg = ctx.message;
  if (!msg) return false;
  const text = "text" in msg && typeof msg.text === "string" ? msg.text : "";
  const entities = msg.entities ?? [];
  const isCommand = entities.some((e) => e.type === "bot_command" && e.offset === 0);
  const username = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "").toLowerCase();
  const mentioned =
    Boolean(username) &&
    entities.some((e) => e.type === "mention") &&
    text.toLowerCase().includes(`@${username}`);
  const replyToBot = Boolean(msg.reply_to_message?.from?.is_bot);
  const isVoiceOrAudio = Boolean(msg.voice || msg.audio);
  // In groups: commands, @mention, reply to bot, or voice/audio reply to bot / any voice in small club
  if (isCommand || mentioned || replyToBot) return true;
  return isVoiceOrAudio && replyToBot;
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

  if (opts?.heardLabel) {
    await ctx.reply(opts.heardLabel);
  }

  const raw = await coachReply({
    userMessage,
    context: [
      themeContextForCoach(),
      `Chat: ${where}. Learner: ${name} (id=${userId}).`,
      "Learner may write in Russian or Polish. Always understand both.",
      "Reply mainly in Polish (A2). Short Russian gloss in parentheses is OK.",
      "Soft-correct into a better Polish sentence. Keep it short (max ~8 lines).",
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

export function createBot(token: string): Bot {
  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    await ctx.reply(
      [
        "Cześć! Jestem Pan Przepraszam — klub polski A2.",
        "Ćwiczymy mówienie i słownictwo.",
        "",
        formatHelp(),
      ].join("\n"),
    );
  });

  bot.command("pomoc", async (ctx) => {
    await ctx.reply(formatHelp());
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
        await ctx.reply(formatTopicPack(pack));
      } catch (error) {
        console.error("topic pack failed", error);
        await ctx.reply(
          `Nie udało się dobrać fraz.\n${geminiErrorHint(error)}`,
        );
      } finally {
        try {
          await ctx.api.deleteMessage(ctx.chat.id, waiting.message_id);
        } catch {
          /* ignore */
        }
      }
      return;
    }
    await ctx.reply(formatThemePost("full"));
    await ctx.reply(
      [
        "🎧 /glos — wymowa zwrotów dnia",
        "📚 /frazy <temat> — top 10 popularnych zwrotów + słowa kluczowe",
        "   np. /frazy на заправке   или   /tema u fryzjera",
      ].join("\n"),
    );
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
      await ctx.reply(formatTopicPack(pack));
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
    const q = buildMcQuestion();
    const kb = new InlineKeyboard();
    q.options.forEach((opt, i) => {
      // callback_data max 64 bytes — store indexes only
      kb.text(`${"ABC"[i]}. ${opt.slice(0, 40)}`, `mc:${q.correctIndex}:${i}`).row();
    });
    await ctx.reply(q.prompt + "\n\nWybierz przycisk 👇", { reply_markup: kb });
  });

  bot.command(["pisz", "slowo"], async (ctx) => {
    if (isGroup(ctx.chat?.type) && ctx.chat?.id) {
      await rememberGroupChatId(ctx.chat.id);
    }
    const { userId } = displayName(ctx);
    const fill = buildFillQuestion();
    await setPendingFill(ctx.chat!.id, userId, {
      expected: fill.expected,
      accepted: fill.accepted,
      hintRu: fill.hintRu,
    });
    await ctx.reply(fill.prompt);
  });

  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;
    if (!data.startsWith("mc:")) {
      await ctx.answerCallbackQuery();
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
        `✅ Dobrze, ${name}! +1 punkt\nNapisz /pisz — krótkie ćwiczenie «jedno słowo».\nLub /quiz — kolejne pytanie z przyciskami.`,
      );
    } else {
      await ctx.answerCallbackQuery({ text: "Nie tym razem" });
      await ctx.reply(
        `❌ Nie tym razem.\nPoprawna była opcja ${"ABC"[correctIndex]}.\nSpróbuj /quiz jeszcze raz — albo /pisz (wpisz jedno słowo).`,
      );
    }
  });

  bot.command("ranking", async (ctx) => {
    const { week, rows } = await leaderboard();
    await ctx.reply(formatLeaderboard(week, rows));
  });

  bot.command("slownik", async (ctx) => {
    if (isGroup(ctx.chat?.type)) {
      await ctx.reply("Słownik słabych słów działa w DM — napisz do mnie prywatnie /slownik.");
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

    // Pending "write one word" exercise takes priority
    const pending = await peekPendingFill(ctx.chat.id, userId);
    if (pending) {
      const answer = normalizeAnswer(text);
      if (!answer) return;
      await takePendingFill(ctx.chat.id, userId);
      if (isFillCorrect(text, {
        id: "pending",
        prompt: "",
        expected: pending.expected,
        accepted: pending.accepted,
        hintRu: pending.hintRu,
      })) {
        await addScore({ userId, displayName: name, points: 1 });
        await ctx.reply(
          `✅ Tak! «${pending.expected}»\n+1 punkt. Jeszcze? /pisz albo /quiz`,
        );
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

    if (isGroup(chatType) && !shouldHandleGroupMessage(ctx)) return;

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
    const chatType = ctx.chat.type;
    if (isGroup(chatType) && !shouldHandleGroupMessage(ctx)) {
      await ctx.reply("W grupie wyślij voice jako odpowiedź (reply) na moją wiadomość.");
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
        await ctx.reply("Nie dosłyszałem. Nagraj jeszcze raz wyraźniej po polsku.");
        return;
      }
      await runCoachTurn(ctx, transcript, {
        heardLabel: `Usłyszałem: «${transcript}»`,
      });
    } catch (error) {
      console.error("voice message failed", error);
      await ctx.reply(
        `Nie udało się rozpoznać głosu.\n${geminiErrorHint(error)}`,
      );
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
  await bot.api.sendMessage(chatId, text);
}
