import { Bot, InputFile, webhookCallback } from "grammy";
import { extractMeta, formatHelp, formatLeaderboard, formatQuizPost, formatThemePost, formatWeakWords, themeContextForCoach } from "./lib/format.js";
import { coachReply, geminiErrorHint } from "./lib/gemini.js";
import {
  addScore,
  getGroupChatId,
  leaderboard,
  listWeakWords,
  rememberGroupChatId,
  saveWeakWord,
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

function shouldHandleGroupText(ctx: {
  message?: {
    text?: string;
    entities?: Array<{ type: string; offset: number }>;
    reply_to_message?: { from?: { username?: string; is_bot?: boolean } };
  };
}): boolean {
  const text = ctx.message?.text ?? "";
  const entities = ctx.message?.entities ?? [];
  const isCommand = entities.some((e) => e.type === "bot_command" && e.offset === 0);
  const username = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "").toLowerCase();
  const mentioned =
    Boolean(username) &&
    entities.some((e) => e.type === "mention") &&
    text.toLowerCase().includes(`@${username}`);
  const replyToBot = Boolean(ctx.message?.reply_to_message?.from?.is_bot);
  return isCommand || mentioned || replyToBot;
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
    await ctx.reply(formatThemePost("full"));
    await ctx.reply("🎧 Napisz /glos żeby usłyszeć wymowę zwrotów.");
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

  bot.command("quiz", async (ctx) => {
    if (isGroup(ctx.chat?.type) && ctx.chat?.id) {
      await rememberGroupChatId(ctx.chat.id);
    }
    await ctx.reply(formatQuizPost());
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
    if (isGroup(chatType) && !shouldHandleGroupText(ctx)) return;

    if (isGroup(chatType) && ctx.chat.id) {
      await rememberGroupChatId(ctx.chat.id);
    }

    const { userId, name } = displayName(ctx);
    const where = chatType === "private" ? "private DM" : "group chat";

    try {
      const raw = await coachReply({
        userMessage: text,
        context: [
          themeContextForCoach(),
          `Chat: ${where}. Learner: ${name} (id=${userId}).`,
          "Reply helpfully. Soft-correct Polish. Keep it short (max ~8 lines).",
          "Put the main Polish sentences first; Russian glosses only in parentheses.",
        ].join("\n"),
      });
      const meta = extractMeta(raw);
      for (const w of meta.weak) {
        await saveWeakWord({ userId, pl: w.pl, gloss: w.gloss });
      }
      if (meta.award) {
        await addScore({ userId, displayName: name, points: 1 });
      }
      await replyTextAndVoice(
        ctx,
        meta.clean || "Napisz proszę jeszcze raz po polsku 🙂",
      );
    } catch (error) {
      console.error("coach failed", error);
      await ctx.reply(
        `Chwilowo nie mogę połączyć się z modelem.\n${geminiErrorHint(error)}`,
      );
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
