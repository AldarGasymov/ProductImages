import { defineEval } from "@grok/agent-sdk/evals";

export default defineEval({
  tags: ["smoke"],
  description: "Loads today's theme via get_daily_theme.",
  async test(t) {
    await t.send("Call get_daily_theme and summarize today's Polish theme title in one line.");
    t.succeeded();
    t.calledTool("get_daily_theme");
  },
});
