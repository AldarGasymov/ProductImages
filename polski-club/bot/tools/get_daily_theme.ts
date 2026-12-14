import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { themeForDate } from "../lib/topics.js";

export default defineTool({
  description:
    "Load today's A2 discussion theme: title, useful phrases, discussion prompts, quiz hints, and tomorrow's teaser.",
  execution: "server",
  effect: "read",
  inputSchema: z.object({}),
  async execute() {
    const bundle = themeForDate();
    return {
      date: bundle.date,
      today: {
        id: bundle.theme.id,
        titlePl: bundle.theme.titlePl,
        titleRu: bundle.theme.titleRu,
        phrases: bundle.theme.phrases,
        discussion: bundle.theme.discussion,
        quizHints: bundle.theme.quizHints,
      },
      tomorrow: {
        id: bundle.tomorrow.id,
        titlePl: bundle.tomorrow.titlePl,
        titleRu: bundle.tomorrow.titleRu,
      },
    };
  },
});
