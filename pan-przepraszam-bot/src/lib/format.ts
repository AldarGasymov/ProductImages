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
      "Przygotujcie 2–3 zdania po polsku.",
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
    "",
    "Odpowiadajcie po polsku. W DM mogę delikatnie poprawić.",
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
    "Odpowiedzcie w grupie. Za próbę +1 punkt (/ranking).",
    `Jutro: ${tomorrow.titlePl}`,
  ].join("\n");
}

export function formatLeaderboard(week: string, rows: ScoreRow[]): string {
  if (rows.length === 0) {
    return `🏆 Ranking (${week})\nNa razie pusto — odpowiedzcie na quiz!`;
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
    "Pan Przepraszam — klub A2",
    "",
    "/tema — temat dnia (gotowy)",
    "/frazy <temat> — top 10 popularnych zwrotów + kluczowe słowa",
    "   np. /frazy на заправке",
    "/glos — wymowa zwrotów dnia (audio)",
    "/quiz — pytanie z przyciskami A/B/C (łatwe)",
    "/pisz — wpisz JEDNO słowo po polsku",
    "/ranking — punkty tygodnia",
    "/slownik — słabe słówka (DM)",
    "/pomoc — ta lista",
    "",
    "Odpowiedzi w rozmowie są też duplikowane audio (wyłącz: VOICE_REPLY=off)",
    "",
    "W grupie: komendy, @bot lub odpowiedź na moją wiadomość.",
    "Możesz pisać po rosyjsku — odpowiem po polsku (krótki tłumaczenie w nawiasie).",
    "W DM: tekst lub voice. W grupie voice: reply na moją wiadomość.",
  ].join("\n");
}

export function themeContextForCoach(): string {
  const { theme, tomorrow } = themeForDate();
  return [
    `Today's theme: ${theme.titlePl} (${theme.titleRu}).`,
    `Phrases: ${theme.phrases.map((p) => p.pl).join(" | ")}`,
    `Discussion prompts: ${theme.discussion.join(" / ")}`,
    `Tomorrow: ${tomorrow.titlePl}.`,
    "Learner language: Russian OK to understand; your reply language: Polish first.",
    "If the learner struggles with a word, mention WEAK_WORD: <polish> | <russian gloss> on its own line at the end.",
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
