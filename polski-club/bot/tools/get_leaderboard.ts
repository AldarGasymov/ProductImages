import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { leaderboard } from "../lib/progress.js";

export default defineTool({
  description: "Show this week's Polski Club point ranking.",
  execution: "server",
  effect: "read",
  inputSchema: z.object({
    limit: z.number().int().min(1).max(20).default(10),
  }),
  async execute({ limit }, ctx) {
    return leaderboard(ctx.host, limit);
  },
});
