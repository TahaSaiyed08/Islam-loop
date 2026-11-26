"use client";

import { create } from "zustand";

import {
  type CompleteLessonMeta,
  DEFAULT_DAILY_GOAL_XP,
  type LessonStat,
  LocalProgressStore,
  type Placement,
  type TodayProgress,
} from "@/lib/progress";

/** The UI talks to progress only through this store, which wraps a ProgressStore. */
const backend = new LocalProgressStore();

type Snapshot = {
  ready: boolean;
  completed: string[];
  points: number;
  streak: number;
  placement: Placement | null;
  dailyGoalXp: number;
  today: TodayProgress;
  lessonStats: Record<string, LessonStat>;
  missedSlugs: string[];
  bookmarks: string[];
};

type State = Snapshot & {
  init: () => void;
  hydrate: () => void;
  completeLesson: (
    slug: string,
    points: number,
    meta?: CompleteLessonMeta
  ) => void;
  savePlacement: (p: Placement) => void;
  setPlacement: (
    startTierOrPlacement: number | Placement,
    skipped?: boolean
  ) => void;
  recordReview: (
    slugs: string[],
    earnedPoints: number,
    passedAll: boolean
  ) => void;
  toggleBookmark: (slug: string) => boolean;
  setDailyGoal: (xp: number) => void;
  reset: () => void;
};

const read = (): Snapshot => {
  const data = backend.getData();
  return {
    ready: true,
    completed: data.completed,
    points: data.points,
    streak: data.streak.count,
    placement: data.placement,
    dailyGoalXp: data.dailyGoalXp,
    today: data.today,
    lessonStats: data.lessonStats,
    missedSlugs: data.missedSlugs,
    bookmarks: data.bookmarks,
  };
};

export const useProgress = create<State>((set) => ({
  ready: false,
  completed: [],
  points: 0,
  streak: 0,
  placement: null,
  dailyGoalXp: DEFAULT_DAILY_GOAL_XP,
  today: { date: "", xp: 0, lessons: 0 },
  lessonStats: {},
  missedSlugs: [],
  bookmarks: [],
  init: () => set(read()),
  hydrate: () => set(read()),
  completeLesson: (slug, points, meta) => {
    backend.completeLesson(slug, points, meta);
    set(read());
  },
  savePlacement: (p) => {
    backend.setPlacement(p);
    set(read());
  },
  setPlacement: (startTierOrPlacement, skipped = false) => {
    const placement: Placement =
      typeof startTierOrPlacement === "number"
        ? {
            startTier: startTierOrPlacement,
            answeredAt: new Date().toISOString(),
            skipped: Boolean(skipped),
          }
        : startTierOrPlacement;
    backend.setPlacement(placement);
    set(read());
  },
  recordReview: (slugs, earnedPoints, passedAll) => {
    backend.recordReview(slugs, earnedPoints, passedAll);
    set(read());
  },
  toggleBookmark: (slug) => {
    const saved = backend.toggleBookmark(slug);
    set(read());
    return saved;
  },
  setDailyGoal: (xp) => {
    backend.setDailyGoal(xp);
    set(read());
  },
  reset: () => {
    backend.reset();
    set(read());
  },
}));
