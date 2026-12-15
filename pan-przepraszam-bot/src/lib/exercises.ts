import type { Lesson } from "./lessons.js";
import { themeForDate, type DailyTheme } from "./topics.js";

export type McQuestion = {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explain: string;
};

export type FillQuestion = {
  id: string;
  prompt: string;
  expected: string;
  accepted: string[];
  hintRu: string;
};

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function pickDistractors(theme: DailyTheme, correct: string, count: number): string[] {
  const pool = [
    ...theme.phrases.map((p) => p.pl),
    ...theme.quizHints,
  ].filter((x) => x.toLowerCase() !== correct.toLowerCase());
  return shuffle(pool).slice(0, count);
}

/** Multiple choice: RU → choose Polish phrase */
export function buildMcQuestion(theme: DailyTheme = themeForDate().theme): McQuestion {
  const phrase = theme.phrases[Math.floor(Math.random() * theme.phrases.length)]!;
  const distractors = pickDistractors(theme, phrase.pl, 2);
  const options = shuffle([phrase.pl, ...distractors]);
  const correctIndex = options.findIndex((o) => o === phrase.pl);
  return {
    id: `mc-${theme.id}-${Date.now()}`,
    prompt: `🎯 Wybierz polski odpowiednik:\n«${phrase.ru}»\n\nTemat: ${theme.titlePl}`,
    options,
    correctIndex: Math.max(0, correctIndex),
    explain: `✅ ${phrase.pl}\n(${phrase.ru})`,
  };
}

/** Fill one word from quizHints / short word from phrase */
export function buildFillQuestion(theme: DailyTheme = themeForDate().theme): FillQuestion {
  const hint = theme.quizHints[Math.floor(Math.random() * theme.quizHints.length)]!;
  const phrase =
    theme.phrases.find((p) => p.pl.toLowerCase().includes(hint.toLowerCase())) ??
    theme.phrases[0]!;

  // Prefer a single vocabulary item as the expected answer
  const expected = hint;
  const accepted = [hint, hint.replace(/ć$/, "c"), hint.replace(/ą$/, "a")].map((s) =>
    normalizeAnswer(s),
  );

  return {
    id: `fill-${theme.id}-${Date.now()}`,
    prompt: [
      "✍️ Napisz JEDNO słowo po polsku:",
      "",
      `Po rosyjsku: «${glossForHint(theme, hint)}»`,
      `Podpowiedź: litera «${hint[0]?.toUpperCase() ?? "?"}»… (${hint.length} liter)`,
      "",
      `Przykład z tematu: ${phrase.pl}`,
      "",
      "Odpowiedz zwykłą wiadomością (jedno słowo).",
    ].join("\n"),
    expected,
    accepted: [...new Set(accepted)],
    hintRu: glossForHint(theme, hint),
  };
}

function glossForHint(theme: DailyTheme, hint: string): string {
  const hit = theme.phrases.find((p) => p.pl.toLowerCase().includes(hint.toLowerCase()));
  if (hit) return `${hint} — z kontekstu: ${hit.ru}`;
  return hint;
}

/** MC from a solo-course lesson phrase */
export function buildMcFromLesson(lesson: Lesson): McQuestion {
  const phrase = lesson.phrases[Math.floor(Math.random() * lesson.phrases.length)]!;
  const distractors = shuffle(
    lesson.phrases.map((p) => p.pl).filter((pl) => pl !== phrase.pl),
  ).slice(0, 2);
  // pad from other phrases' keys if needed
  while (distractors.length < 2) {
    distractors.push(lesson.phrases[distractors.length % lesson.phrases.length]!.pl + "?");
  }
  const options = shuffle([phrase.pl, ...distractors.slice(0, 2)]);
  const correctIndex = options.findIndex((o) => o === phrase.pl);
  return {
    id: `mc-lesson-${lesson.id}-${Date.now()}`,
    prompt: `🎯 Lekcja ${lesson.id}: wybierz polski odpowiednik:\n«${phrase.ru}»\n\n${lesson.titlePl}`,
    options,
    correctIndex: Math.max(0, correctIndex),
    explain: `✅ ${phrase.pl}\n(${phrase.ru})`,
  };
}

/** Fill one keyword from the current lesson */
export function buildFillFromLesson(lesson: Lesson): FillQuestion {
  const phrase = lesson.phrases[Math.floor(Math.random() * lesson.phrases.length)]!;
  const key = phrase.keys[0] ?? phrase.pl.split(/\s+/)[0] ?? phrase.pl;
  const expected = key;
  const accepted = [key, key.replace(/ć$/, "c"), key.replace(/ą$/, "a")].map((s) =>
    normalizeAnswer(s),
  );
  return {
    id: `fill-lesson-${lesson.id}-${Date.now()}`,
    prompt: [
      `✍️ Lekcja ${lesson.id} — napisz JEDNO słowo:`,
      "",
      `Z frazy: ${phrase.pl}`,
      `(${phrase.ru})`,
      "",
      `Kluczowe słowo zaczyna się na «${expected[0]?.toUpperCase() ?? "?"}»… (${expected.length} liter)`,
      "",
      "Odpowiedz zwykłą wiadomością.",
    ].join("\n"),
    expected,
    accepted: [...new Set(accepted)],
    hintRu: phrase.ru,
  };
}

export function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[!.?,;:"«»]/g, "")
    .replace(/\s+/g, " ");
}

export function isFillCorrect(answer: string, question: FillQuestion): boolean {
  const n = normalizeAnswer(answer);
  if (!n) return false;
  if (question.accepted.includes(n)) return true;
  // allow the word inside a short sentence
  return question.accepted.some((a) => n === a || n.split(" ").includes(a));
}
