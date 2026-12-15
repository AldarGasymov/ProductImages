import { defineSchedule } from "@grok/agent-sdk/schedules";
import telegram from "../channels/telegram.js";
import { readGroupChatId } from "../lib/progress.js";

/** ~19:00 Europe/Warsaw in winter (UTC+1). */
export default defineSchedule({
  cron: "0 18 * * *",
  async run({ receive, waitUntil, appAuth, host }) {
    const chatId = await readGroupChatId(host);
    waitUntil(
      receive(telegram, {
        auth: appAuth,
        target: chatId == null ? {} : { chatId },
        message: [
          "Evening Polski Club quiz for the learning group.",
          "1) Call get_daily_theme.",
          "2) Post 3 short A2 quiz prompts tied to today's theme (fill-in or translate PL↔RU).",
          "3) Invite people to answer in the group; say you will award points with record_score.",
          "4) End with tomorrow's theme title so they can prepare.",
          "5) Call post_group_message once with the full quiz post.",
          "Keep it playful and short.",
        ].join("\n"),
      }),
    );
  },
});
