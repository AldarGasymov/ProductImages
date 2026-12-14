import { GoogleGenerativeAI } from "@google/generative-ai";

function apiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim().replace(/^["']|["']$/g, "");
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  return key;
}

function client() {
  return new GoogleGenerativeAI(apiKey());
}

const SYSTEM = `You are Pan Przepraszam, a friendly A2 Polish coach for a small Telegram study group.
Goals: spoken fluency and vocabulary. Tone: warm, short, encouraging. Never shame mistakes.
Prefer Polish for practice; add brief Russian glosses when helpful.
Keep replies under 1200 characters. No markdown tables.`;

/** Free-tier friendly IDs as of late 2026 (AI Studio / Gemini API). */
const DEFAULT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3.6-flash",
];

export async function coachReply(input: {
  userMessage: string;
  context: string;
}): Promise<string> {
  const preferred = process.env.GEMINI_MODEL?.trim();
  const models = preferred
    ? [preferred, ...DEFAULT_MODELS.filter((m) => m !== preferred)]
    : DEFAULT_MODELS;

  const prompt = `${input.context}\n\nLearner message:\n${input.userMessage}`;
  let lastError: unknown;

  for (const modelName of models) {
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
