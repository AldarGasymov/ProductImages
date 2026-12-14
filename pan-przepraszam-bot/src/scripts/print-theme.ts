import { formatQuizPost, formatThemePost } from "../lib/format.js";
import { themeForDate } from "../lib/topics.js";

const bundle = themeForDate();
console.log(JSON.stringify({ countHint: "see topics.ts", today: bundle.theme.id, tomorrow: bundle.tomorrow.id }, null, 2));
console.log("\n--- THEME ---\n");
console.log(formatThemePost("full"));
console.log("\n--- QUIZ ---\n");
console.log(formatQuizPost());
