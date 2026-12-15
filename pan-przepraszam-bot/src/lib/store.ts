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

export type PendingFill = {
  expected: string;
  accepted: string[];
  hintRu: string;
  exp: number;
};

export type UserMode = "solo" | "group";

export type UserProfile = {
  mode: UserMode;
  lessonId: number;
  displayName: string;
  updatedAt: number;
};

type Db = {
  groupChatId: number | null;
  boards: Record<string, Record<string, ScoreRow>>;
  weak: Record<string, WeakWord[]>;
  pendingFills: Record<string, PendingFill>;
  profiles: Record<string, UserProfile>;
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
    const data = JSON.parse(raw) as Partial<Db>;
    return {
      groupChatId: data.groupChatId ?? null,
      boards: data.boards ?? {},
      weak: data.weak ?? {},
      pendingFills: data.pendingFills ?? {},
      profiles: data.profiles ?? {},
    };
  } catch {
    return {
      groupChatId: null,
      boards: {},
      weak: {},
      pendingFills: {},
      profiles: {},
    };
  }
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const db = await load();
  return db.profiles[userId] ?? null;
}

export async function setUserMode(
  userId: string,
  mode: UserMode,
  displayName: string,
): Promise<UserProfile> {
  const db = await load();
  const prev = db.profiles[userId];
  const next: UserProfile = {
    mode,
    lessonId: prev?.lessonId ?? 1,
    displayName: displayName || prev?.displayName || userId,
    updatedAt: Date.now(),
  };
  db.profiles[userId] = next;
  await save(db);
  return next;
}

export async function getOrCreateProfile(
  userId: string,
  displayName: string,
): Promise<UserProfile> {
  const existing = await getUserProfile(userId);
  if (existing) return existing;
  return setUserMode(userId, "group", displayName);
}

export async function setLessonProgress(
  userId: string,
  lessonId: number,
  displayName: string,
): Promise<UserProfile> {
  const db = await load();
  const prev = db.profiles[userId];
  const next: UserProfile = {
    mode: prev?.mode ?? "solo",
    lessonId: Math.max(1, Math.min(20, Math.floor(lessonId))),
    displayName: displayName || prev?.displayName || userId,
    updatedAt: Date.now(),
  };
  db.profiles[userId] = next;
  await save(db);
  return next;
}

export async function advanceLesson(
  userId: string,
  displayName: string,
): Promise<UserProfile> {
  const prev = await getOrCreateProfile(userId, displayName);
  const nextId = prev.lessonId >= 20 ? 20 : prev.lessonId + 1;
  return setLessonProgress(userId, nextId, displayName);
}

function fillKey(chatId: number | string, userId: string): string {
  return `${chatId}:${userId}`;
}

export async function setPendingFill(
  chatId: number | string,
  userId: string,
  fill: Omit<PendingFill, "exp">,
  ttlMs = 15 * 60_000,
): Promise<void> {
  const db = await load();
  if (!db.pendingFills) db.pendingFills = {};
  db.pendingFills[fillKey(chatId, userId)] = { ...fill, exp: Date.now() + ttlMs };
  await save(db);
}

export async function takePendingFill(
  chatId: number | string,
  userId: string,
): Promise<PendingFill | null> {
  const db = await load();
  if (!db.pendingFills) db.pendingFills = {};
  const key = fillKey(chatId, userId);
  const pending = db.pendingFills[key];
  if (!pending) return null;
  delete db.pendingFills[key];
  await save(db);
  if (pending.exp < Date.now()) return null;
  return pending;
}

export async function peekPendingFill(
  chatId: number | string,
  userId: string,
): Promise<PendingFill | null> {
  const db = await load();
  const pending = db.pendingFills?.[fillKey(chatId, userId)];
  if (!pending) return null;
  if (pending.exp < Date.now()) {
    delete db.pendingFills![fillKey(chatId, userId)];
    await save(db);
    return null;
  }
  return pending;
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
