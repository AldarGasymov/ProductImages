import {
  defineChannel,
  localDevStrict,
  POST,
  sharedSecretAuth,
} from "@grok/agent-sdk/channels";
import * as z from "zod/v4";
import { rememberGroupChatId } from "../lib/progress.js";
import {
  formatAgentPrompt,
  parseUpdate,
  sendTelegramMessage,
  shouldHandleInChat,
  type TelegramChatType,
} from "../lib/telegram.js";

type TelegramState = {
  chatId: number;
  chatType: TelegramChatType | "";
  userId: number;
  displayName: string;
};

export default defineChannel<TelegramState>({
  auth: [
    sharedSecretAuth({
      header: "x-telegram-bot-api-secret-token",
      secret: "TELEGRAM_WEBHOOK_SECRET",
    }),
    localDevStrict(),
  ],
  state: {
    chatId: 0,
    chatType: "",
    userId: 0,
    displayName: "",
  },
  routes: [
    POST("/webhook", {
      description: "Telegram Bot API update webhook",
      bodySchema: z.unknown(),
      handler: async (_request, { send, waitUntil, body, host }) => {
        const inbound = parseUpdate(body, process.env.TELEGRAM_BOT_USERNAME);
        if (inbound.kind === "ignore") {
          return new Response(null, { status: 202 });
        }
        if (!shouldHandleInChat(inbound)) {
          return new Response(null, { status: 202 });
        }

        if (inbound.chatType === "group" || inbound.chatType === "supergroup") {
          waitUntil(rememberGroupChatId(host, inbound.chatId));
        }

        const continuationToken =
          inbound.chatType === "private"
            ? `tg:dm:${inbound.userId}`
            : `tg:group:${inbound.chatId}`;

        waitUntil(
          send(formatAgentPrompt(inbound), {
            continuationToken,
            admission: "coalesce",
            title:
              inbound.chatType === "private"
                ? `DM ${inbound.displayName}`
                : `Group ${inbound.chatId}`,
            state: {
              chatId: inbound.chatId,
              chatType: inbound.chatType,
              userId: inbound.userId,
              displayName: inbound.displayName,
            },
          }),
        );
        return new Response(null, { status: 202 });
      },
    }),
  ],
  receive: async (input, { send }) => {
    const chatIdRaw = input.target?.chatId;
    const chatId =
      typeof chatIdRaw === "number"
        ? chatIdRaw
        : typeof chatIdRaw === "string" && /^-?\d+$/.test(chatIdRaw)
          ? Number(chatIdRaw)
          : Number(process.env.TELEGRAM_GROUP_CHAT_ID ?? 0);

    return send(input.message, {
      auth: input.auth,
      continuationToken: chatId ? `tg:schedule:${chatId}` : "tg:schedule:group",
      admission: "coalesce",
      title: "Polski Club schedule",
      state: {
        chatId,
        chatType: "supergroup",
        userId: 0,
        displayName: "schedule",
      },
    });
  },
  events: {
    async "message.completed"(event, channel) {
      if (event.data.finishReason === "tool_call" || event.data.text === "") {
        return;
      }
      const chatId = channel.state.chatId;
      if (!chatId) return;
      await sendTelegramMessage({ chatId, text: event.data.text });
    },
  },
});
