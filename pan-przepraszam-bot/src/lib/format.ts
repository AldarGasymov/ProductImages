import { themeForDate, type DailyTheme } from "./topics.js";
import type { ScoreRow, WeakWord } from "./store.js";

export function formatThemePost(kind: "full" | "teaser" = "full"): string {
  const { date, theme, tomorrow } = themeForDate();
  const phrases = theme.phrases
    .map((p, i) => `${i + 1}. ${p.pl}\n   (${p.ru})`)
    .join("\n");
  const questions = theme.discussion.map((q, i) => `${i + 1}) ${q}`).join("\n");

  if (kind === "teaser") {
    return [
      `🌙 Jutro: ${tomorrow.titlePl} (${tomorrow.titleRu})`,
      "Przygotujcie 2–3 zdania / omówcie w grupie.",
    ].join("\n");
  }

  return [
    `☀️ Temat dnia (${date})`,
    `${theme.titlePl} — ${theme.titleRu}`,
    "",
    "Przydatne zwroty:",
    phrases,
    "",
    "Do rozmowy w grupie:",
    questions,
    "",
    `🔜 Jutro: ${tomorrow.titlePl}`,
  ].join("\n");
}

export function formatQuizPost(): string {
  const { theme, tomorrow } = themeForDate();
  const hint = theme.quizHints[0] ?? "temat";
  return [
    `🎯 Mini-quiz: ${theme.titlePl}`,
    "",
    `1) Przetłumacz na polski: «${theme.phrases[0]?.ru ?? hint}»`,
    `2) Użyj w zdaniu słowa/zwrotu: «${hint}»`,
    `3) Co znaczy: «${theme.phrases[2]?.pl ?? theme.quizHints[1] ?? hint}»?`,
    "",
    "Odpowiedzi w DM (przycisk pod zadaniem).",
    `Jutro: ${tomorrow.titlePl}`,
  ].join("\n");
}

export function formatLeaderboard(week: string, rows: ScoreRow[]): string {
  if (rows.length === 0) {
    return `🏆 Ranking (${week})\nNa razie pusto — zrób /quiz w DM!`;
  }
  const body = rows
    .map((r, i) => `${i + 1}. ${r.displayName} — ${r.points} pkt (${r.answers} odp.)`)
    .join("\n");
  return `🏆 Ranking tygodnia ${week}\n${body}`;
}

export function formatWeakWords(words: WeakWord[]): string {
  if (words.length === 0) {
    return "Twój słownik słabych słów jest pusty. Super — ćwicz dalej w DM!";
  }
  return [
    "📚 Słabe słówka (do powtórki):",
    ...words.map((w, i) => `${i + 1}. ${w.pl}${w.gloss ? ` — ${w.gloss}` : ""} (×${w.misses})`),
  ].join("\n");
}

export function formatHelp(): string {
  return [
    "Pan Przepraszam — klub A1–A2",
    "",
    "/tryb — indywidualny lub grupowy",
    "",
    "👤 Indywidualny: /lekcja · /dalej · /cwicz",
    "👥 Grupowy: /tema w grupie, odpowiedzi w DM",
    "",
    "/tema — temat dnia (grupa → przyciski do DM)",
    "/frazy <temat> — top 10 zwrotów + słowa kluczowe",
    "/quiz — DM: A/B/C; grupa: link do DM",
    "/pisz — DM: jedno słowo",
    "/glos — audio wymowy",
    "/ranking — punkty",
    "/slownik — słabe słowa (DM)",
    "",
    "Pisz po rosyjsku — odpowiem po polsku.",
  ].join("\n");
}

export function themeContextForCoach(): string {
  const { theme, tomorrow } = themeForDate();
  return [
    `Today's theme: ${theme.titlePl} (${theme.titleRu}).`,
    `Phrases: ${theme.phrases.map((p) => p.pl).join(" | ")}`,
    `Discussion prompts: ${theme.discussion.join(" / ")}`,
    `Tomorrow: ${tomorrow.titlePl}.`,
    "Learner may use Russian language; your reply language: Polish first.",
    "Never mention РФ, Russia, Russian Federation, politics, or citizenship.",
    "If the learner struggles with a word, mention WEAK_WORD: <polish> | <gloss in Russian language> on its own line at the end.",
    "If they made a sincere attempt, mention AWARD_POINT at the end.",
  ].join("\n");
}

export function extractMeta(reply: string): {
  clean: string;
  weak: Array<{ pl: string; gloss: string }>;
  award: boolean;
} {
  const weak: Array<{ pl: string; gloss: string }> = [];
  let award = false;
  const lines = reply.split("\n");
  const kept: string[] = [];
  for (const line of lines) {
    const weakMatch = line.match(/^WEAK_WORD:\s*(.+?)(?:\s*\|\s*(.*))?$/i);
    if (weakMatch) {
      weak.push({ pl: weakMatch[1]!.trim(), gloss: (weakMatch[2] ?? "").trim() });
      continue;
    }
    if (/^AWARD_POINT\s*$/i.test(line.trim())) {
      award = true;
      continue;
    }
    kept.push(line);
  }
  return { clean: kept.join("\n").trim(), weak, award };
}

export type { DailyTheme };
