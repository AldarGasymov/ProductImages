import { GoogleGenerativeAI } from "@google/generative-ai";

function apiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  return key;
}

function client() {
  return new GoogleGenerativeAI(apiKey());
}

const SYSTEM = `You are Pan Przepraszam, a friendly A2 Polish coach for a small Telegram study club.
Goals: spoken fluency and vocabulary. Tone: warm, short, encouraging. Never shame mistakes.

Language rules (strict):
- UNDERSTAND the learner in Russian OR Polish (or mixed). Russian here means the language only.
- ANSWER mainly in Polish (A2-simple sentences).
- You may add a short gloss in Russian language in parentheses after a hard word or after the whole reply (1 line max).
- Do NOT write long replies in Russian. Polish first.
- Soft-correct: show a better Polish sentence, then optionally (krótki sens po rosyjsku).

Content ban (strict):
- Never mention РФ, Russia, Russian Federation, or related politics, flags, wars, or citizenship.
- Do not assume the learner's nationality or homeland.
- Keep examples in everyday Poland / neutral life. If the learner brings politics, gently steer back to language practice.
Keep replies under 1200 characters. No markdown tables.`;

/** Free-tier friendly IDs as of late 2026 (AI Studio / Gemini API). */
const DEFAULT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3.6-flash",
];

function modelCandidates(): string[] {
  const preferred = process.env.GEMINI_MODEL?.trim();
  return preferred
    ? [preferred, ...DEFAULT_MODELS.filter((m) => m !== preferred)]
    : DEFAULT_MODELS;
}

export async function coachReply(input: {
  userMessage: string;
  context: string;
}): Promise<string> {
  const prompt = `${input.context}\n\nLearner message:\n${input.userMessage}`;
  let lastError: unknown;

  for (const modelName of modelCandidates()) {
    try {
      const model = client().getGenerativeModel({
        model: modelName,
        systemInstruction: SYSTEM,
      });
      const result = await model.generateContent(prompt);
      const text = result.response.text()?.trim();
      if (!text) continue;
      console.log(`Gemini OK via ${modelName}`);
      return text.slice(0, 3500);
    } catch (error) {
      lastError = error;
      console.error(`Gemini model ${modelName} failed:`, error);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** Transcribe learner voice/audio (Polish A2) to plain text. */
export async function transcribePolishAudio(input: {
  bytes: Buffer;
  mimeType: string;
}): Promise<string> {
  const mimeType = input.mimeType.includes("ogg")
    ? "audio/ogg"
    : input.mimeType.includes("mp4") || input.mimeType.includes("m4a")
      ? "audio/mp4"
      : input.mimeType.includes("mpeg") || input.mimeType.includes("mp3")
        ? "audio/mpeg"
        : input.mimeType.includes("wav")
          ? "audio/wav"
          : "audio/ogg";

  const prompt =
    "Transcribe this learner audio to plain text only. " +
    "Audio may be Polish, Russian language, or mixed (language practice — not nationality). " +
    "Return only the transcript in the language spoken, no quotes, no commentary.";

  let lastError: unknown;
  for (const modelName of modelCandidates()) {
    try {
      const model = client().getGenerativeModel({ model: modelName });
      const result = await model.generateContent([
        { text: prompt },
        {
          inlineData: {
            mimeType,
            data: input.bytes.toString("base64"),
          },
        },
      ]);
      const text = result.response.text()?.trim();
      if (!text) continue;
      console.log(`STT OK via ${modelName}`);
      return text.replace(/^["«]|["»]$/g, "").trim();
    } catch (error) {
      lastError = error;
      console.error(`STT model ${modelName} failed:`, error);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export type TopicPhrase = {
  pl: string;
  ru: string;
  keys: string[];
};

export type TopicPack = {
  topicPl: string;
  topicRu: string;
  phrases: TopicPhrase[];
};

function extractJsonObject(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced?.[1] ?? raw).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON object in model output");
  return JSON.parse(body.slice(start, end + 1));
}

/** Top everyday A2 phrases for a free-form topic (RU or PL), with keywords. */
export async function generateTopPhrases(topic: string): Promise<TopicPack> {
  const prompt = [
    "Build a phrase pack for learners of Polish at A2 (glosses in Russian language).",
    `Topic from the user (Polish or Russian language): «${topic.trim()}»`,
    "Return ONLY valid JSON (no markdown) with this shape:",
    '{',
    '  "topicPl": "Polish topic title",',
    '  "topicRu": "Topic title in Russian language",',
    '  "phrases": [',
    '    { "pl": "Polish phrase", "ru": "Meaning in Russian language", "keys": ["key1", "key2"] }',
    "  ]",
    "}",
    "Rules:",
    "- Exactly 10 phrases.",
    "- Most popular / useful everyday spoken phrases for that topic in Poland.",
    "- A2 level, short, natural.",
    "- keys: 1–3 important vocabulary words FROM the Polish phrase (base forms preferred).",
    "- No numbering inside pl/ru strings.",
    "- Never mention РФ, Russia, Russian Federation, politics, or citizenship.",
  ].join("\n");

  let lastError: unknown;
  for (const modelName of modelCandidates()) {
    try {
      const model = client().getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result.response.text()?.trim();
      if (!text) continue;
      const parsed = extractJsonObject(text) as {
        topicPl?: unknown;
        topicRu?: unknown;
        phrases?: unknown;
      };
      if (!Array.isArray(parsed.phrases)) continue;
      const phrases: TopicPhrase[] = parsed.phrases
        .map((row) => {
          const r = row as { pl?: unknown; ru?: unknown; keys?: unknown };
          const pl = String(r.pl ?? "").trim();
          const ru = String(r.ru ?? "").trim();
          const keys = Array.isArray(r.keys)
            ? r.keys.map((k) => String(k).trim()).filter(Boolean).slice(0, 3)
            : [];
          return pl ? { pl, ru, keys } : null;
        })
        .filter((x): x is TopicPhrase => Boolean(x))
        .slice(0, 10);
      if (phrases.length < 5) continue;
      console.log(`Topic pack OK via ${modelName} (${phrases.length})`);
      return {
        topicPl: String(parsed.topicPl ?? topic).trim() || topic.trim(),
        topicRu: String(parsed.topicRu ?? topic).trim() || topic.trim(),
        phrases,
      };
    } catch (error) {
      lastError = error;
      console.error(`Topic pack model ${modelName} failed:`, error);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export function formatTopicPack(pack: TopicPack): string {
  const lines = pack.phrases.map((p, i) => {
    let pl = p.pl;
    for (const key of [...p.keys].sort((a, b) => b.length - a.length)) {
      if (!key) continue;
      const re = new RegExp(`(${escapeRegExp(key)})`, "ig");
      pl = pl.replace(re, "«$1»");
    }
    const keys = p.keys.length ? `🔑 ${p.keys.join(", ")}` : "";
    return [`${i + 1}. ${pl}`, `   (${p.ru})`, keys ? `   ${keys}` : ""]
      .filter(Boolean)
      .join("\n");
  });

  return [
    `📚 Top 10 zwrotów: ${pack.topicPl}`,
    `   (${pack.topicRu})`,
    "",
    "Kluczowe słowa w «cudzysłowie».",
    "",
    ...lines,
    "",
    "Dalej: /quiz · /pisz · lub napisz po rosyjsku — odpowiem po polsku.",
  ].join("\n");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function geminiErrorHint(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (/API_KEY|api key|403|401|invalid/i.test(msg)) {
    return "Problem z GEMINI_API_KEY w pliku .env — sprawdź klucz na aistudio.google.com/apikey";
  }
  if (/404|not found|model/i.test(msg)) {
    return "Model Gemini niedostępny. Dopisz do .env: GEMINI_MODEL=gemini-3.5-flash-lite";
  }
  if (/quota|rate|429/i.test(msg)) {
    return "Limit darmowego Gemini na teraz wyczerpany — spróbuj za kilka minut.";
  }
  return "Błąd Gemini — zajrzyj do okna cmd (coach failed / Gemini model).";
}
