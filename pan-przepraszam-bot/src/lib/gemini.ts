import { GoogleGenerativeAI } from "@google/generative-ai";

function apiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  return key;
}

function client() {
  return new GoogleGenerativeAI(apiKey());
}

const SYSTEM = `You are Pan Przepraszam, a friendly A2 Polish coach for a small Telegram study group of Russian speakers.
Goals: spoken fluency and vocabulary. Tone: warm, short, encouraging. Never shame mistakes.

Language rules (strict):
- UNDERSTAND the learner in Russian OR Polish (or mixed).
- ANSWER mainly in Polish (A2-simple sentences).
- You may add a short Russian gloss in parentheses after a hard word or after the whole reply (1 line max).
- Do NOT write long replies in Russian. Polish first.
- Soft-correct: show a better Polish sentence, then optionally (русский смысл).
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
    "Learners are Russian speakers practicing Polish: audio may be Russian, Polish, or mixed. " +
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
