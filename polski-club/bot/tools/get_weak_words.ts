import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { listWeakWords } from "../lib/progress.js";

export default defineTool({
  description: "List a learner's weak words for spaced review in DM.",
  execution: "server",
  effect: "read",
  inputSchema: z.object({
    userId: z.string().min(1),
    limit: z.number().int().min(1).max(20).default(8),
  }),
  async execute({ userId, limit }, ctx) {
    const words = await listWeakWords(ctx.host, userId, limit);
    return { userId, words };
  },
});
