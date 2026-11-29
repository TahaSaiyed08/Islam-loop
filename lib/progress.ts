export type Placement = {
  /** Tier the learner starts at. Tiers below it are marked "skipped". */
  startTier: number;
  answeredAt: string;
  skipped: boolean;
};

export type StreakState = { count: number; lastDay: string | null };

export const DEFAULT_DAILY_GOAL_XP = 20;
export const DAILY_GOAL_OPTIONS = [20, 50, 100] as const;

export type TodayProgress = {
  date: string;
  xp: number;
  lessons: number;
};

export type LessonStat = {
  bestAccuracy: number; // 0..100
  attempts: number;
  lastPracticedAt: string; // ISO timestamp
};

export type CompleteLessonMeta = {
  accuracy?: number; // 0..100
  hadMistake?: boolean;
  now?: Date;
};

export type ProgressData = {
  completed: string[];
  points: number;
  streak: StreakState;
  placement: Placement | null;
  dailyGoalXp: number;
  today: TodayProgress;
  lessonStats: Record<string, LessonStat>;
  missedSlugs: string[];
  bookmarks: string[];
};

/**
 * The only thing the UI knows about progress. Swap the implementation
 * (e.g. an account-backed store) without touching any component.
 */
export interface ProgressStore {
  getCompleted(): string[];
  markComplete(slug: string): void;
  getPoints(): number;
  addPoints(n: number, now?: Date): void;
  getStreak(now?: Date): StreakState;
  touchStreak(now?: Date): StreakState;
  getPlacement(): Placement | null;
  setPlacement(p: Placement): void;
  getDailyGoal(): number;
  setDailyGoal(xp: number): void;
  getToday(now?: Date): TodayProgress;
  getLessonStats(): Record<string, LessonStat>;
  getMissedSlugs(): string[];
  getBookmarks(): string[];
  toggleBookmark(slug: string): boolean;
  completeLesson(
    slug: string,
    earnedPoints: number,
    meta?: CompleteLessonMeta
  ): void;
  recordReview(
    slugs: string[],
    earnedPoints: number,
    passedAll: boolean,
    now?: Date
  ): void;
  getData(now?: Date): ProgressData;
  reset(): void;
}

const KEY = "the-roadmap:progress:v1";

const empty = (now: Date = new Date()): ProgressData => ({
  completed: [],
  points: 0,
  streak: { count: 0, lastDay: null },
  placement: null,
  dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
  today: { date: dayKey(now), xp: 0, lessons: 0 },
  lessonStats: {},
  missedSlugs: [],
  bookmarks: [],
});

/** Local calendar day, e.g. "2026-11-24" (the learner's own timezone). */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function defaultStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function dedupeStrings(arr: unknown): string[] {
  if (!Array.isArray(arr)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of arr) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed.length > 0 && !seen.has(trimmed)) {
        seen.add(trimmed);
        out.push(trimmed);
      }
    }
  }
  return out;
}

function clampAccuracy(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function rollToday(today: TodayProgress, now: Date): TodayProgress {
  const key = dayKey(now);
  return today.date === key ? { ...today } : { date: key, xp: 0, lessons: 0 };
}

function computeStreak(s: StreakState, now: Date): StreakState {
  if (!s.lastDay) return { count: 0, lastDay: null };
  const alive =
    s.lastDay === dayKey(now) || s.lastDay === dayKey(addDays(now, -1));
  return { count: alive ? s.count : 0, lastDay: s.lastDay };
}

function nextStreak(s: StreakState, now: Date): StreakState {
  const today = dayKey(now);
  if (s.lastDay === today) {
    return s.count >= 1 ? s : { count: 1, lastDay: today };
  }
  const continues = s.lastDay === dayKey(addDays(now, -1));
  return {
    count: continues ? s.count + 1 : 1,
    lastDay: today,
  };
}

function cloneStats(
  stats: Record<string, LessonStat>
): Record<string, LessonStat> {
  const out: Record<string, LessonStat> = {};
  for (const [slug, stat] of Object.entries(stats)) {
    out[slug] = { ...stat };
  }
  return out;
}

function latestTimestamp(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (Number.isFinite(ta) && Number.isFinite(tb)) {
    return tb >= ta ? b : a;
  }
  if (Number.isFinite(tb)) return b;
  if (Number.isFinite(ta)) return a;
  return b > a ? b : a;
}

function parse(raw: string | null): ProgressData | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const j = parsed as Record<string, unknown>;
    const d = empty();

    d.completed = dedupeStrings(j.completed);
    if (
      typeof j.points === "number" &&
      Number.isFinite(j.points) &&
      j.points >= 0
    ) {
      d.points = j.points;
    }

    if (j.streak && typeof j.streak === "object" && !Array.isArray(j.streak)) {
      const s = j.streak as Record<string, unknown>;
      if (
        typeof s.count === "number" &&
        Number.isFinite(s.count) &&
        s.count >= 0
      ) {
        d.streak = {
          count: Math.floor(s.count),
          lastDay: typeof s.lastDay === "string" ? s.lastDay : null,
        };
      }
    }

    if (
      j.placement &&
      typeof j.placement === "object" &&
      !Array.isArray(j.placement)
    ) {
      const p = j.placement as Record<string, unknown>;
      if (
        typeof p.startTier === "number" &&
        Number.isFinite(p.startTier) &&
        p.startTier >= 1
      ) {
        d.placement = {
          startTier: Math.floor(p.startTier),
          answeredAt: typeof p.answeredAt === "string" ? p.answeredAt : "",
          skipped: Boolean(p.skipped),
        };
      }
    }

    if (
      typeof j.dailyGoalXp === "number" &&
      Number.isFinite(j.dailyGoalXp) &&
      j.dailyGoalXp > 0
    ) {
      d.dailyGoalXp = Math.round(j.dailyGoalXp);
    }

    if (j.today && typeof j.today === "object" && !Array.isArray(j.today)) {
      const t = j.today as Record<string, unknown>;
      if (typeof t.date === "string" && t.date.length > 0) {
        d.today = {
          date: t.date,
          xp:
            typeof t.xp === "number" && Number.isFinite(t.xp) && t.xp >= 0
              ? t.xp
              : 0,
          lessons:
            typeof t.lessons === "number" &&
            Number.isFinite(t.lessons) &&
            t.lessons >= 0
              ? Math.floor(t.lessons)
              : 0,
        };
      }
    }

    if (
      j.lessonStats &&
      typeof j.lessonStats === "object" &&
      !Array.isArray(j.lessonStats)
    ) {
      for (const [slug, rawStat] of Object.entries(
        j.lessonStats as Record<string, unknown>
      )) {
        const trimmed = slug.trim();
        if (
          !trimmed ||
          !rawStat ||
          typeof rawStat !== "object" ||
          Array.isArray(rawStat)
        ) {
          continue;
        }
        const st = rawStat as Record<string, unknown>;
        const bestAccuracy =
          typeof st.bestAccuracy === "number" &&
          Number.isFinite(st.bestAccuracy)
            ? clampAccuracy(st.bestAccuracy)
            : 0;
        const attempts =
          typeof st.attempts === "number" &&
          Number.isFinite(st.attempts) &&
          st.attempts >= 0
            ? Math.floor(st.attempts)
            : 0;
        const lastPracticedAt =
          typeof st.lastPracticedAt === "string" ? st.lastPracticedAt : "";
        const prev = d.lessonStats[trimmed];
        d.lessonStats[trimmed] = prev
          ? {
              bestAccuracy: Math.max(prev.bestAccuracy, bestAccuracy),
              attempts: Math.max(prev.attempts, attempts),
              lastPracticedAt: latestTimestamp(
                prev.lastPracticedAt,
                lastPracticedAt
              ),
            }
          : { bestAccuracy, attempts, lastPracticedAt };
      }
    }

    d.missedSlugs = dedupeStrings(j.missedSlugs);
    d.bookmarks = dedupeStrings(j.bookmarks);

    return d;
  } catch {
    return null;
  }
}

/**
 * localStorage-backed store. If storage is blocked or throws, progress is
 * kept in memory for the session so the site still works.
 */
export class LocalProgressStore implements ProgressStore {
  private mem: ProgressData = empty();
  private dirty = false;
  private lastStorage: Storage | null = null;
  private lastStorageRaw: string | null = null;

  constructor(private getStorage: () => Storage | null = defaultStorage) {}

  private read(): ProgressData {
    try {
      const storage = this.getStorage();
      if (!storage) return this.mem;
      const raw = storage.getItem(KEY);
      if (raw === null) {
        if (
          !this.dirty &&
          this.lastStorageRaw !== null &&
          (storage === this.lastStorage ||
            this.lastStorage?.getItem(KEY) === null)
        ) {
          this.mem = empty();
          this.lastStorageRaw = null;
        }
        return this.mem;
      }
      if (this.dirty && raw === this.lastStorageRaw) {
        return this.mem;
      }
      const parsed = parse(raw);
      if (parsed) {
        this.mem = parsed;
        this.dirty = false;
        this.lastStorage = storage;
        this.lastStorageRaw = raw;
      }
    } catch {
      /* storage blocked: use the in-memory copy */
    }
    return this.mem;
  }

  private write(d: ProgressData): void {
    this.mem = d;
    const serialized = JSON.stringify(d);
    try {
      const storage = this.getStorage();
      if (!storage) {
        this.dirty = true;
        return;
      }
      storage.setItem(KEY, serialized);
      this.dirty = false;
      this.lastStorage = storage;
      this.lastStorageRaw = serialized;
    } catch {
      /* storage blocked or quota exceeded: keep going in memory */
      this.dirty = true;
    }
  }

  getCompleted() {
    return [...this.read().completed];
  }

  markComplete(slug: string) {
    const trimmed = slug.trim();
    if (!trimmed) return;
    const d = this.read();
    if (!d.completed.includes(trimmed)) {
      this.write({ ...d, completed: [...d.completed, trimmed] });
    }
  }

  getPoints() {
    return this.read().points;
  }

  addPoints(n: number, now: Date = new Date()) {
    if (!Number.isFinite(n) || n <= 0) return;
    const d = this.read();
    const today = rollToday(d.today, now);
    this.write({
      ...d,
      points: d.points + n,
      today: { ...today, xp: today.xp + n },
    });
  }

  getStreak(now: Date = new Date()): StreakState {
    return computeStreak(this.read().streak, now);
  }

  touchStreak(now: Date = new Date()): StreakState {
    const d = this.read();
    const streak = nextStreak(d.streak, now);
    if (
      streak.count === d.streak.count &&
      streak.lastDay === d.streak.lastDay
    ) {
      return streak;
    }
    this.write({ ...d, streak });
    return streak;
  }

  getPlacement() {
    const p = this.read().placement;
    return p ? { ...p } : null;
  }

  setPlacement(p: Placement) {
    const startTier =
      typeof p.startTier === "number" &&
      Number.isFinite(p.startTier) &&
      p.startTier >= 1
        ? Math.floor(p.startTier)
        : 1;
    this.write({ ...this.read(), placement: { ...p, startTier } });
  }

  getDailyGoal(): number {
    return this.read().dailyGoalXp;
  }

  setDailyGoal(xp: number): void {
    if (!Number.isFinite(xp) || xp <= 0) return;
    const d = this.read();
    this.write({ ...d, dailyGoalXp: Math.round(xp) });
  }

  getToday(now: Date = new Date()): TodayProgress {
    return rollToday(this.read().today, now);
  }

  getLessonStats(): Record<string, LessonStat> {
    return cloneStats(this.read().lessonStats);
  }

  getMissedSlugs(): string[] {
    return [...this.read().missedSlugs];
  }

  getBookmarks(): string[] {
    return [...this.read().bookmarks];
  }

  toggleBookmark(slug: string): boolean {
    const trimmed = slug.trim();
    if (!trimmed) return false;
    const d = this.read();
    const exists = d.bookmarks.includes(trimmed);
    const bookmarks = exists
      ? d.bookmarks.filter((s) => s !== trimmed)
      : [...d.bookmarks, trimmed];
    this.write({ ...d, bookmarks });
    return !exists;
  }

  completeLesson(
    slug: string,
    earnedPoints: number,
    meta?: CompleteLessonMeta
  ): void {
    const trimmed = slug.trim();
    if (!trimmed) return;
    const now = meta?.now ?? new Date();
    const d = this.read();
    const today = rollToday(d.today, now);
    const safeXp =
      Number.isFinite(earnedPoints) && earnedPoints > 0 ? earnedPoints : 0;

    const completed = d.completed.includes(trimmed)
      ? d.completed
      : [...d.completed, trimmed];

    const hasAccuracy =
      typeof meta?.accuracy === "number" && Number.isFinite(meta.accuracy);
    const accuracy = hasAccuracy
      ? clampAccuracy(meta!.accuracy!)
      : meta?.hadMistake
        ? 0
        : 100;
    const hadMistake =
      meta?.hadMistake ?? (hasAccuracy ? accuracy < 100 : false);

    const prev = d.lessonStats[trimmed];
    const lessonStats: Record<string, LessonStat> = {
      ...d.lessonStats,
      [trimmed]: {
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
        attempts: (prev?.attempts ?? 0) + 1,
        lastPracticedAt: now.toISOString(),
      },
    };

    const missedSlugs = hadMistake
      ? d.missedSlugs.includes(trimmed)
        ? d.missedSlugs
        : [...d.missedSlugs, trimmed]
      : d.missedSlugs.filter((s) => s !== trimmed);

    this.write({
      ...d,
      completed,
      points: d.points + safeXp,
      streak: nextStreak(d.streak, now),
      today: {
        date: today.date,
        xp: today.xp + safeXp,
        lessons: today.lessons + 1,
      },
      lessonStats,
      missedSlugs,
    });
  }

  recordReview(
    slugs: string[],
    earnedPoints: number,
    passedAll: boolean,
    now: Date = new Date()
  ): void {
    const uniqueSlugs = dedupeStrings(slugs.map((s) => s.trim()));
    const d = this.read();
    const today = rollToday(d.today, now);
    const safeXp =
      Number.isFinite(earnedPoints) && earnedPoints > 0 ? earnedPoints : 0;

    const streak =
      uniqueSlugs.length > 0 || safeXp > 0
        ? nextStreak(d.streak, now)
        : d.streak;

    const lessonStats = cloneStats(d.lessonStats);
    const nowIso = now.toISOString();
    for (const slug of uniqueSlugs) {
      const prev = lessonStats[slug];
      lessonStats[slug] = {
        bestAccuracy: passedAll
          ? Math.max(prev?.bestAccuracy ?? 0, 100)
          : (prev?.bestAccuracy ?? 0),
        attempts: (prev?.attempts ?? 0) + 1,
        lastPracticedAt: passedAll ? nowIso : (prev?.lastPracticedAt ?? nowIso),
      };
    }

    const reviewedSet = new Set(uniqueSlugs);
    const missedSlugs = passedAll
      ? d.missedSlugs.filter((s) => !reviewedSet.has(s))
      : d.missedSlugs;

    this.write({
      ...d,
      points: d.points + safeXp,
      streak,
      today: {
        ...today,
        xp: today.xp + safeXp,
      },
      lessonStats,
      missedSlugs,
    });
  }

  getData(now: Date = new Date()): ProgressData {
    const d = this.read();
    return {
      completed: [...d.completed],
      points: d.points,
      streak: computeStreak(d.streak, now),
      placement: d.placement ? { ...d.placement } : null,
      dailyGoalXp: d.dailyGoalXp,
      today: rollToday(d.today, now),
      lessonStats: cloneStats(d.lessonStats),
      missedSlugs: [...d.missedSlugs],
      bookmarks: [...d.bookmarks],
    };
  }

  reset() {
    this.mem = empty();
    this.dirty = false;
    this.lastStorage = null;
    this.lastStorageRaw = null;
    try {
      this.getStorage()?.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
}
