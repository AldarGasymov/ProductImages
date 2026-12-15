import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

const voice = process.env.TTS_VOICE?.trim() || "pl-PL-ZofiaNeural";

/** Strip Russian glosses / markdown so Polish TTS sounds clean. */
export function textForSpeech(text: string): string {
  return text
    .replace(/\([^)]*[\u0400-\u04FF][^)]*\)/g, "")
    .replace(/[\u0400-\u04FF]+/g, " ")
    .replace(/[*_`#>/]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

export function voiceRepliesEnabled(): boolean {
  const raw = (process.env.VOICE_REPLY ?? "always").trim().toLowerCase();
  return raw !== "off" && raw !== "0" && raw !== "false" && raw !== "no";
}

/** Polish neural TTS via Edge Read Aloud (no API key). Returns MP3. */
export async function synthesizePolishMp3(text: string): Promise<Buffer> {
  const cleaned = textForSpeech(text);
  if (!cleaned) throw new Error("empty TTS text");

  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(escapeXml(cleaned), { rate: "-5%" });
  const buf = await streamToBuffer(audioStream);
  if (buf.length < 100) throw new Error("TTS returned empty audio");
  return buf;
}

export function buildThemeNarration(phrases: Array<{ pl: string }>): string {
  const lines = phrases.slice(0, 5).map((p, i) => `${i + 1}. ${p.pl}`);
  return ["Temat dnia. Powtórz za mną.", ...lines].join(" ");
}
