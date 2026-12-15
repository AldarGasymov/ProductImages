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

type Kv = {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
};

type HostKv = { kv: Kv };

type WeekBoard = {
  week: string;
  scores: Record<string, ScoreRow>;
};

type WeakStore = {
  userId: string;
  words: WeakWord[];
};

function isoWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function boardKey(week = isoWeekKey()): string {
  return `polski:board:${week}`;
}

function weakKey(userId: string): string {
  return `polski:weak:${userId}`;
}

export const GROUP_CHAT_KEY = "polski:group_chat_id";

export async function rememberGroupChatId(host: HostKv, chatId: number): Promise<void> {
  await host.kv.put(GROUP_CHAT_KEY, { chatId });
}

export async function readGroupChatId(host: HostKv): Promise<number | null> {
  const fromEnv = process.env.TELEGRAM_GROUP_CHAT_ID?.trim();
  if (fromEnv && /^-?\d+$/.test(fromEnv)) {
    return Number(fromEnv);
  }
  const stored = await host.kv.get(GROUP_CHAT_KEY);
  if (stored && typeof stored === "object" && stored !== null && "chatId" in stored) {
    const chatId = (stored as { chatId: unknown }).chatId;
    if (typeof chatId === "number") return chatId;
  }
  return null;
}

export async function addScore(
  host: HostKv,
  input: { userId: string; displayName: string; points: number },
): Promise<ScoreRow> {
  const week = isoWeekKey();
  const key = boardKey(week);
  const existing = (await host.kv.get(key)) as WeekBoard | undefined;
  const board: WeekBoard = existing?.scores
    ? existing
    : { week, scores: {} };
  const prev = board.scores[input.userId];
  const next: ScoreRow = {
    userId: input.userId,
    displayName: input.displayName || prev?.displayName || input.userId,
    points: (prev?.points ?? 0) + Math.max(0, Math.floor(input.points)),
    answers: (prev?.answers ?? 0) + 1,
  };
  board.scores[input.userId] = next;
  await host.kv.put(key, board);
  return next;
}

export async function leaderboard(host: HostKv, limit = 10): Promise<{
  week: string;
  rows: ScoreRow[];
}> {
  const week = isoWeekKey();
  const board = (await host.kv.get(boardKey(week))) as WeekBoard | undefined;
  const rows = Object.values(board?.scores ?? {}).sort((a, b) => b.points - a.points);
  return { week, rows: rows.slice(0, Math.max(1, Math.min(limit, 20))) };
}

export async function saveWeakWord(
  host: HostKv,
  input: { userId: string; pl: string; gloss: string },
): Promise<WeakWord> {
  const key = weakKey(input.userId);
  const store = ((await host.kv.get(key)) as WeakStore | undefined) ?? {
    userId: input.userId,
    words: [],
  };
  const pl = input.pl.trim();
  const existing = store.words.find((w) => w.pl.toLowerCase() === pl.toLowerCase());
  if (existing) {
    existing.misses += 1;
    if (input.gloss.trim()) existing.gloss = input.gloss.trim();
    await host.kv.put(key, store);
    return existing;
  }
  const word: WeakWord = { pl, gloss: input.gloss.trim(), misses: 1 };
  store.words.push(word);
  store.words.sort((a, b) => b.misses - a.misses);
  store.words = store.words.slice(0, 40);
  await host.kv.put(key, store);
  return word;
}

export async function listWeakWords(
  host: HostKv,
  userId: string,
  limit = 8,
): Promise<WeakWord[]> {
  const store = (await host.kv.get(weakKey(userId))) as WeakStore | undefined;
  return (store?.words ?? []).slice(0, Math.max(1, Math.min(limit, 20)));
}
