import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { readGroupChatId } from "../lib/progress.js";
import { sendTelegramMessage } from "../lib/telegram.js";

export default defineTool({
  description:
    "Post a message to the learning group's Telegram chat (morning theme, evening quiz, ranking).",
  execution: "server",
  effect: "write",
  inputSchema: z.object({
    text: z.string().min(1).max(3500),
  }),
  dryRunResult: ({ text }) => ({ dryRun: true, posted: false, chars: text.length }),
  async execute({ text }, ctx) {
    if (ctx.session.purpose === "eval") {
      return { posted: false, reason: "eval_skip" };
    }
    const chatId = await readGroupChatId(ctx.host);
    if (chatId == null) {
      return {
        posted: false,
        reason: "missing_group_chat_id",
        hint: "Set TELEGRAM_GROUP_CHAT_ID or send any group message the bot can see once.",
      };
    }
    const result = await sendTelegramMessage({ chatId, text });
    if (!result.ok) {
      return { posted: false, reason: result.error };
    }
    return { posted: true, chatId, messageId: result.messageId };
  },
});
