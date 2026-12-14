import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { saveWeakWord } from "../lib/progress.js";

export default defineTool({
  description:
    "Remember a word or phrase the learner struggled with, for later DM review.",
  execution: "server",
  effect: "idempotent",
  inputSchema: z.object({
    userId: z.string().min(1),
    pl: z.string().min(1).max(80),
    gloss: z.string().max(120).default(""),
  }),
  dryRunResult: ({ userId, pl, gloss }) => ({ dryRun: true, userId, pl, gloss }),
  async execute({ userId, pl, gloss }, ctx) {
    const word = await saveWeakWord(ctx.host, { userId, pl, gloss });
    return word;
  },
});
