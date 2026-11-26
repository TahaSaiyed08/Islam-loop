import { beforeEach, describe, expect, it } from "vitest";

import {
  DEFAULT_DAILY_GOAL_XP,
  LocalProgressStore,
  dayKey,
} from "@/lib/progress";
import { useProgress } from "@/store/use-progress";

function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

const throwing: Storage = {
  get length(): number {
    throw new Error("blocked");
  },
  clear() {
    throw new Error("blocked");
  },
  getItem() {
    throw new Error("blocked");
  },
  key() {
    throw new Error("blocked");
  },
  removeItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("blocked");
  },
};

describe("LocalProgressStore", () => {
  it("survives a reload (a new instance over the same storage)", () => {
    const s = fakeStorage();
    const a = new LocalProgressStore(() => s);
    a.markComplete("1.1.1");
    a.addPoints(20);
    a.setPlacement({ startTier: 3, answeredAt: "now", skipped: false });
    const b = new LocalProgressStore(() => s);
    expect(b.getCompleted()).toEqual(["1.1.1"]);
    expect(b.getPoints()).toBe(20);
    expect(b.getPlacement()?.startTier).toBe(3);
  });

  it("does not double-count a completed lesson", () => {
    const a = new LocalProgressStore(() => fakeStorage());
    a.markComplete("1.1.1");
    a.markComplete("1.1.1");
    expect(a.getCompleted()).toEqual(["1.1.1"]);
  });

  it("still works when localStorage throws (in memory)", () => {
    const a = new LocalProgressStore(() => throwing);
    expect(() => a.markComplete("1.1.1")).not.toThrow();
    a.addPoints(10);
    expect(a.getCompleted()).toEqual(["1.1.1"]);
    expect(a.getPoints()).toBe(10);
    expect(() => a.reset()).not.toThrow();
    expect(a.getCompleted()).toEqual([]);
  });

  it("works when there is no storage at all", () => {
    const a = new LocalProgressStore(() => null);
    a.markComplete("1.1.1");
    expect(a.getCompleted()).toEqual(["1.1.1"]);
  });

  it("ignores corrupt or non-object stored data", () => {
    const s = fakeStorage();
    s.setItem("the-roadmap:progress:v1", "{not json");
    expect(new LocalProgressStore(() => s).getCompleted()).toEqual([]);

    s.setItem("the-roadmap:progress:v1", "null");
    expect(new LocalProgressStore(() => s).getPoints()).toBe(0);

    s.setItem("the-roadmap:progress:v1", "[1,2,3]");
    expect(new LocalProgressStore(() => s).getDailyGoal()).toBe(
      DEFAULT_DAILY_GOAL_XP
    );
  });

  it("hydrates legacy v1 payloads cleanly with defaults for new fields", () => {
    const s = fakeStorage();
    s.setItem(
      "the-roadmap:progress:v1",
      JSON.stringify({
        completed: ["1.1.1", "1.1.1"],
        points: 30,
        streak: { count: 2, lastDay: "2026-11-24" },
        placement: { startTier: 2, answeredAt: "2026-11-24", skipped: false },
      })
    );
    const store = new LocalProgressStore(() => s);
    const now = new Date(2026, 10, 25, 10, 0);
    const data = store.getData(now);
    expect(data.completed).toEqual(["1.1.1"]);
    expect(data.points).toBe(30);
    expect(data.dailyGoalXp).toBe(DEFAULT_DAILY_GOAL_XP);
    expect(data.today).toEqual({ date: "2026-11-25", xp: 0, lessons: 0 });
    expect(data.lessonStats).toEqual({});
    expect(data.missedSlugs).toEqual([]);
    expect(data.bookmarks).toEqual([]);
  });

  it("tracks daily quests and rolls over on a new calendar day", () => {
    const s = fakeStorage();
    const store = new LocalProgressStore(() => s);
    const day1 = new Date(2026, 10, 24, 9, 0);
    const day2 = new Date(2026, 10, 25, 8, 0);

    store.completeLesson("1.1.1", 10, { accuracy: 100, now: day1 });
    store.addPoints(5, day1);
    expect(store.getToday(day1)).toEqual({
      date: "2026-11-24",
      xp: 15,
      lessons: 1,
    });

    expect(store.getToday(day2)).toEqual({
      date: "2026-11-25",
      xp: 0,
      lessons: 0,
    });
    store.completeLesson("1.1.3", 20, { accuracy: 100, now: day2 });
    expect(store.getToday(day2)).toEqual({
      date: "2026-11-25",
      xp: 20,
      lessons: 1,
    });
    expect(store.getPoints()).toBe(35);
  });

  it("guards addPoints and setDailyGoal against invalid values", () => {
    const s = fakeStorage();
    const store = new LocalProgressStore(() => s);
    store.addPoints(Number.NaN);
    store.addPoints(-10);
    store.addPoints(Number.POSITIVE_INFINITY);
    expect(store.getPoints()).toBe(0);

    store.setDailyGoal(50);
    expect(store.getDailyGoal()).toBe(50);
    store.setDailyGoal(0);
    store.setDailyGoal(-20);
    store.setDailyGoal(Number.NaN);
    expect(store.getDailyGoal()).toBe(50);

    const reloaded = new LocalProgressStore(() => s);
    expect(reloaded.getDailyGoal()).toBe(50);
  });

  it("tracks lessonStats, missedSlugs, and recordReview accuracy cleanly", () => {
    const s = fakeStorage();
    const store = new LocalProgressStore(() => s);
    const t1 = new Date(2026, 10, 20, 12, 0);
    const t2 = new Date(2026, 10, 21, 12, 0);
    const t3 = new Date(2026, 10, 22, 12, 0);

    store.completeLesson("1.1.1", 10, {
      accuracy: 50,
      hadMistake: true,
      now: t1,
    });
    expect(store.getMissedSlugs()).toEqual(["1.1.1"]);
    expect(store.getLessonStats()["1.1.1"]).toEqual({
      bestAccuracy: 50,
      attempts: 1,
      lastPracticedAt: t1.toISOString(),
    });

    // Failed review preserves missed status and does not inflate today.lessons
    store.recordReview(["1.1.1"], 10, false, t2);
    expect(store.getMissedSlugs()).toEqual(["1.1.1"]);
    expect(store.getToday(t2)).toEqual({
      date: "2026-11-21",
      xp: 10,
      lessons: 0,
    });
    expect(store.getLessonStats()["1.1.1"].attempts).toBe(2);
    expect(store.getLessonStats()["1.1.1"].bestAccuracy).toBe(50);

    // Passing review clears missedSlugs and bumps bestAccuracy to 100
    store.recordReview(["1.1.1"], 20, true, t3);
    expect(store.getMissedSlugs()).toEqual([]);
    expect(store.getLessonStats()["1.1.1"]).toEqual({
      bestAccuracy: 100,
      attempts: 3,
      lastPracticedAt: t3.toISOString(),
    });

    // Replaying with a mistake re-adds to missedSlugs while keeping monotonic bestAccuracy
    store.completeLesson("1.1.1", 10, {
      accuracy: 67,
      hadMistake: true,
      now: t3,
    });
    expect(store.getMissedSlugs()).toEqual(["1.1.1"]);
    expect(store.getLessonStats()["1.1.1"].bestAccuracy).toBe(100);
  });

  it("toggles bookmarks idempotently and clears all extended fields on reset", () => {
    const s = fakeStorage();
    const store = new LocalProgressStore(() => s);

    expect(store.toggleBookmark("1.1.1")).toBe(true);
    expect(store.toggleBookmark("1.2.1")).toBe(true);
    expect(store.getBookmarks()).toEqual(["1.1.1", "1.2.1"]);
    expect(store.toggleBookmark("1.1.1")).toBe(false);
    expect(store.getBookmarks()).toEqual(["1.2.1"]);

    store.setDailyGoal(100);
    store.completeLesson("1.1.1", 20, { hadMistake: true });
    store.touchStreak();
    store.reset();

    const b = new LocalProgressStore(() => s);
    expect(b.getCompleted()).toEqual([]);
    expect(b.getStreak().count).toBe(0);
    expect(b.getDailyGoal()).toBe(DEFAULT_DAILY_GOAL_XP);
    expect(b.getLessonStats()).toEqual({});
    expect(b.getMissedSlugs()).toEqual([]);
    expect(b.getBookmarks()).toEqual([]);
  });

  it("counts a daily streak in local time", () => {
    const a = new LocalProgressStore(() => fakeStorage());
    const d = (day: number) => new Date(2026, 10, day, 23, 30);
    expect(a.touchStreak(d(1)).count).toBe(1);
    expect(a.touchStreak(d(1)).count).toBe(1);
    expect(a.touchStreak(d(2)).count).toBe(2);
    expect(a.touchStreak(d(3)).count).toBe(3);
    expect(a.getStreak(d(5)).count).toBe(0); // missed the 4th
    expect(a.touchStreak(d(5)).count).toBe(1);
  });

  it("formats day keys from local date parts", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("useProgress Zustand store", () => {
  beforeEach(() => {
    useProgress.getState().reset();
  });

  it("hydrates and executes lesson, review, bookmark, goal, and placement actions", () => {
    useProgress.getState().hydrate();
    expect(useProgress.getState().ready).toBe(true);

    useProgress.getState().setDailyGoal(50);
    expect(useProgress.getState().dailyGoalXp).toBe(50);

    useProgress
      .getState()
      .completeLesson("1.1.1", 10, { accuracy: 50, hadMistake: true });
    expect(useProgress.getState().completed).toEqual(["1.1.1"]);
    expect(useProgress.getState().points).toBe(10);
    expect(useProgress.getState().missedSlugs).toEqual(["1.1.1"]);
    expect(useProgress.getState().today.lessons).toBe(1);

    useProgress.getState().recordReview(["1.1.1"], 15, true);
    expect(useProgress.getState().points).toBe(25);
    expect(useProgress.getState().missedSlugs).toEqual([]);
    expect(useProgress.getState().today.xp).toBe(25);

    expect(useProgress.getState().toggleBookmark("1.1.1")).toBe(true);
    expect(useProgress.getState().bookmarks).toEqual(["1.1.1"]);

    useProgress.getState().setPlacement(4, false);
    expect(useProgress.getState().placement?.startTier).toBe(4);

    useProgress.getState().savePlacement({
      startTier: 2,
      answeredAt: "2026-11-26T00:00:00Z",
      skipped: true,
    });
    expect(useProgress.getState().placement?.startTier).toBe(2);
    expect(useProgress.getState().placement?.skipped).toBe(true);

    useProgress.getState().reset();
    expect(useProgress.getState().completed).toEqual([]);
    expect(useProgress.getState().bookmarks).toEqual([]);
    expect(useProgress.getState().dailyGoalXp).toBe(DEFAULT_DAILY_GOAL_XP);
  });
});
