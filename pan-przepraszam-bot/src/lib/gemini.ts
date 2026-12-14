import { GoogleGenerativeAI } from "@google/generative-ai";

function client() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenerativeAI(key);
}

const SYSTEM = `You are Pan Przepraszam, a friendly A2 Polish coach for a small Telegram study group.
Goals: spoken fluency and vocabulary. Tone: warm, short, encouraging. Never shame mistakes.
Prefer Polish for practice; add brief Russian glosses when helpful.
Keep replies under 1200 characters. No markdown tables.`;

export async function coachReply(input: {
  userMessage: string;
  context: string;
}): Promise<string> {
  const model = client().getGenerativeModel({
    model: process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash",
    systemInstruction: SYSTEM,
  });
  const prompt = `${input.context}\n\nLearner message:\n${input.userMessage}`;
  const result = await model.generateContent(prompt);
  const text = result.response.text()?.trim();
  if (!text) return "Spróbujmy jeszcze raz — napisz krótką odpowiedź po polsku.";
  return text.slice(0, 3500);
}
