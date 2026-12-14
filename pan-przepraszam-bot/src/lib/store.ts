import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type ScoreRow = {
  userId: string;
  displayName: string;
  points: number;
  answers: number;
};

export type WeakWord = {
  pl: string;
  gloss: string;
  misses: number;
};

type Db = {
  groupChatId: number | null;
  boards: Record<string, Record<string, ScoreRow>>;
  weak: Record<string, WeakWord[]>;
};

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "store.json");

function isoWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

async function load(): Promise<Db> {
  try {
    const raw = await readFile(DB_PATH, "utf8");
    return JSON.parse(raw) as Db;
  } catch {
    return { groupChatId: null, boards: {}, weak: {} };
  }
}

async function save(db: Db): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export async function rememberGroupChatId(chatId: number): Promise<void> {
  const db = await load();
  db.groupChatId = chatId;
  await save(db);
}

export async function getGroupChatId(): Promise<number | null> {
  const fromEnv = process.env.TELEGRAM_GROUP_CHAT_ID?.trim();
  if (fromEnv && /^-?\d+$/.test(fromEnv)) return Number(fromEnv);
  const db = await load();
  return db.groupChatId;
}

export async function addScore(input: {
  userId: string;
  displayName: string;
  points: number;
}): Promise<ScoreRow> {
  const db = await load();
  const week = isoWeekKey();
  const board = db.boards[week] ?? {};
  const prev = board[input.userId];
  const next: ScoreRow = {
    userId: input.userId,
    displayName: input.displayName || prev?.displayName || input.userId,
    points: (prev?.points ?? 0) + Math.max(0, Math.floor(input.points)),
    answers: (prev?.answers ?? 0) + 1,
  };
  board[input.userId] = next;
  db.boards[week] = board;
  await save(db);
  return next;
}

export async function leaderboard(limit = 10): Promise<{ week: string; rows: ScoreRow[] }> {
  const db = await load();
  const week = isoWeekKey();
  const rows = Object.values(db.boards[week] ?? {}).sort((a, b) => b.points - a.points);
  return { week, rows: rows.slice(0, Math.max(1, Math.min(limit, 20))) };
}

export async function saveWeakWord(input: {
  userId: string;
  pl: string;
  gloss: string;
}): Promise<WeakWord> {
  const db = await load();
  const list = db.weak[input.userId] ?? [];
  const pl = input.pl.trim();
  const existing = list.find((w) => w.pl.toLowerCase() === pl.toLowerCase());
  if (existing) {
    existing.misses += 1;
    if (input.gloss.trim()) existing.gloss = input.gloss.trim();
    db.weak[input.userId] = list;
    await save(db);
    return existing;
  }
  const word: WeakWord = { pl, gloss: input.gloss.trim(), misses: 1 };
  list.push(word);
  list.sort((a, b) => b.misses - a.misses);
  db.weak[input.userId] = list.slice(0, 40);
  await save(db);
  return word;
}

export async function listWeakWords(userId: string, limit = 8): Promise<WeakWord[]> {
  const db = await load();
  return (db.weak[userId] ?? []).slice(0, Math.max(1, Math.min(limit, 20)));
}
