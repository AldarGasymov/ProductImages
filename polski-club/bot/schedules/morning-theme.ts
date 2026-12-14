import { defineSchedule } from "@grok/agent-sdk/schedules";
import telegram from "../channels/telegram.js";
import { readGroupChatId } from "../lib/progress.js";

/** ~08:00 Europe/Warsaw in winter (UTC+1). Adjust after deploy if needed. */
export default defineSchedule({
  cron: "0 7 * * *",
  async run({ receive, waitUntil, appAuth, host }) {
    const chatId = await readGroupChatId(host);
    waitUntil(
      receive(telegram, {
        auth: appAuth,
        target: chatId == null ? {} : { chatId },
        message: [
          "Morning Polski Club drop for the learning group.",
          "1) Call get_daily_theme.",
          "2) Compose a short group post in Polish (with brief RU glosses):",
          "   - today's theme title",
          "   - 5 useful phrases",
          "   - 3 discussion questions for the group",
          "   - tomorrow theme teaser (title only)",
          "3) Call post_group_message with that text.",
          "Keep it friendly and under 25 lines. Do not quiz yet.",
        ].join("\n"),
      }),
    );
  },
});
