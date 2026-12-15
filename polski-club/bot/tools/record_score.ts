import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import { addScore } from "../lib/progress.js";

export default defineTool({
  description:
    "Add weekly points for a learner after a correct quiz answer, spoken attempt, or completed drill. Use small increments (1–3).",
  execution: "server",
  effect: "idempotent",
  inputSchema: z.object({
    userId: z.string().min(1),
    displayName: z.string().min(1),
    points: z.number().int().min(1).max(5).default(1),
    reason: z.string().max(120).optional(),
  }),
  dryRunResult: ({ userId, displayName, points }) => ({
    dryRun: true,
    userId,
    displayName,
    points,
  }),
  async execute({ userId, displayName, points, reason }, ctx) {
    const row = await addScore(ctx.host, { userId, displayName, points });
    return {
      weekPoints: row.points,
      answers: row.answers,
      displayName: row.displayName,
      reason: reason ?? null,
    };
  },
});
