/** Minimal Telegram Bot API helpers. Token never logged. */

export type TelegramChatType = "private" | "group" | "supergroup" | "channel";

export type TelegramUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
};

export type TelegramChat = {
  id: number;
  type: TelegramChatType;
  title?: string;
};

export type TelegramMessage = {
  message_id: number;
  date: number;
  chat: TelegramChat;
  from?: TelegramUser;
  text?: string;
  entities?: Array<{ type: string; offset: number; length: number }>;
  reply_to_message?: { from?: TelegramUser };
};

export type TelegramUpdate = {
  update_id: number;
  message?: TelegramMessage;
};

export type ParsedInbound =
  | { kind: "ignore"; reason: string }
  | {
      kind: "message";
      chatId: number;
      chatType: TelegramChatType;
      userId: number;
      displayName: string;
      username?: string;
      text: string;
      isCommand: boolean;
      isMentionOrReply: boolean;
    };

function botToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN is not set");
  }
  return token;
}

export function displayName(user: TelegramUser): string {
  const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return full || user.username || String(user.id);
}

export function parseUpdate(update: unknown, botUsername?: string): ParsedInbound {
  if (!update || typeof update !== "object") {
    return { kind: "ignore", reason: "not_object" };
  }
  const message = (update as TelegramUpdate).message;
  if (!message?.text || !message.from) {
    return { kind: "ignore", reason: "no_text_message" };
  }
  if (message.chat.type === "channel") {
    return { kind: "ignore", reason: "channel" };
  }

  const text = message.text.trim();
  const entities = message.entities ?? [];
  const isCommand = entities.some((e) => e.type === "bot_command" && e.offset === 0);
  const mention = botUsername
    ? entities.some((e) => e.type === "mention") &&
      text.toLowerCase().includes(`@${botUsername.toLowerCase()}`)
    : false;
  const replyToBot =
    Boolean(botUsername) &&
    Boolean(message.reply_to_message?.from?.username) &&
    message.reply_to_message?.from?.username?.toLowerCase() === botUsername!.toLowerCase();

  return {
    kind: "message",
    chatId: message.chat.id,
    chatType: message.chat.type,
    userId: message.from.id,
    displayName: displayName(message.from),
    username: message.from.username,
    text,
    isCommand,
    isMentionOrReply: mention || Boolean(replyToBot),
  };
}

export function shouldHandleInChat(
  inbound: Extract<ParsedInbound, { kind: "message" }>,
): boolean {
  if (inbound.chatType === "private") return true;
  return inbound.isCommand || inbound.isMentionOrReply;
}

export async function sendTelegramMessage(input: {
  chatId: number | string;
  text: string;
  replyToMessageId?: number;
}): Promise<{ ok: true; messageId: number } | { ok: false; error: string }> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${botToken()}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: input.chatId,
        text: input.text,
        reply_to_message_id: input.replyToMessageId,
        disable_web_page_preview: true,
      }),
    });
    const payload = (await response.json()) as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    };
    if (!response.ok || !payload.ok || payload.result?.message_id == null) {
      return { ok: false, error: payload.description ?? `http_${response.status}` };
    }
    return { ok: true, messageId: payload.result.message_id };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "send_failed" };
  }
}

export function formatAgentPrompt(inbound: Extract<ParsedInbound, { kind: "message" }>): string {
  const where = inbound.chatType === "private" ? "private DM" : "group chat";
  return [
    `Telegram ${where} from ${inbound.displayName} (userId=${inbound.userId}, chatId=${inbound.chatId}).`,
    `Message: ${inbound.text}`,
    "",
    "Reply in a way that fits the chat: short in group, a bit more coaching in DM.",
    "Prefer Polish for practice content; short Russian glosses are OK when helpful.",
  ].join("\n");
}
