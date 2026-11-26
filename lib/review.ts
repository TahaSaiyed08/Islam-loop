import type { Source } from "@/content/schema";

import { type Challenge, isQuestion, lessonToChallenges } from "./challenges";
import { type Catalog, type PlayableLesson, isVisible } from "./content";
import type { ProgressData } from "./progress";

export const STALE_REVIEW_DAYS = 3;
const DAY_MS = 86_400_000;

export type ReviewReason = "missed" | "low_accuracy" | "stale";

export type ReviewProgressInput = Pick<
  ProgressData,
  "completed" | "lessonStats" | "missedSlugs"
> & {
  bookmarks?: string[];
};

export type DueReviewLesson = {
  slug: string;
  lesson: PlayableLesson;
  reason: ReviewReason;
  priority: 0 | 1 | 2;
  bestAccuracy: number | null;
  attempts: number;
  lastPracticedAt: string | null;
  daysSincePractice: number | null;
};

export type QuestionChallenge = Extract<Challenge, { type: "SELECT" | "ORDER" }>;

export type ReviewDeckItem = {
  id: string;
  lessonSlug: string;
  lessonTitle: string;
  tier: number;
  reason: ReviewReason;
  primarySource?: Source;
  challenge: QuestionChallenge;
};

function compareSlug(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  return (
    (pa[0] ?? 0) - (pb[0] ?? 0) ||
    (pa[1] ?? 0) - (pb[1] ?? 0) ||
    (pa[2] ?? 0) - (pb[2] ?? 0)
  );
}

function isEligibleLesson(lesson: PlayableLesson | undefined): lesson is PlayableLesson {
  return (
    !!lesson &&
    isVisible(lesson) &&
    !lesson.isCheckpoint &&
    lesson.mechanic !== "boss_checkpoint"
  );
}

/**
 * Returns verified, visible non-checkpoint lessons due for spaced-repetition
 * review, ordered: missedSlugs (0) -> bestAccuracy < 100 (1) -> stale >= 3d or missing stats (2).
 */
export function getDueReviewLessons(
  catalog: Catalog,
  progress: ReviewProgressInput,
  now: Date = new Date()
): DueReviewLesson[] {
  const missedSet = new Set(progress.missedSlugs);
  const candidates = new Set<string>([
    ...progress.missedSlugs,
    ...progress.completed,
  ]);
  const due: DueReviewLesson[] = [];
  const nowMs = now.getTime();

  for (const slug of candidates) {
    const lesson = catalog.bySlug.get(slug);
    if (!isEligibleLesson(lesson)) continue;

    const stat = progress.lessonStats[slug];
    const parsedTs = stat?.lastPracticedAt
      ? Date.parse(stat.lastPracticedAt)
      : Number.NaN;
    const validTs = Number.isFinite(parsedTs);
    const daysSincePractice = validTs
      ? Math.max(0, Math.floor((nowMs - parsedTs) / DAY_MS))
      : null;

    let reason: ReviewReason | null = null;
    let priority: 0 | 1 | 2 = 2;

    if (missedSet.has(slug)) {
      reason = "missed";
      priority = 0;
    } else if (stat && stat.bestAccuracy < 100) {
      reason = "low_accuracy";
      priority = 1;
    } else if (!stat || !validTs || nowMs - parsedTs >= STALE_REVIEW_DAYS * DAY_MS) {
      reason = "stale";
      priority = 2;
    }

    if (!reason) continue;

    due.push({
      slug,
      lesson,
      reason,
      priority,
      bestAccuracy: stat ? stat.bestAccuracy : null,
      attempts: stat ? stat.attempts : 0,
      lastPracticedAt: stat?.lastPracticedAt || null,
      daysSincePractice,
    });
  }

  due.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const accA = a.bestAccuracy ?? (a.priority === 0 ? 0 : 100);
    const accB = b.bestAccuracy ?? (b.priority === 0 ? 0 : 100);
    if (accA !== accB) return accA - accB;

    const tsA = a.lastPracticedAt ? Date.parse(a.lastPracticedAt) : Number.NaN;
    const tsB = b.lastPracticedAt ? Date.parse(b.lastPracticedAt) : Number.NaN;
    const validA = Number.isFinite(tsA);
    const validB = Number.isFinite(tsB);
    if (validA !== validB) return validA ? 1 : -1;
    if (validA && validB && tsA !== tsB) return tsA - tsB;

    return compareSlug(a.slug, b.slug);
  });

  return due;
}

/**
 * Builds an adaptive review deck of up to `maxQuestions` question challenges
 * by round-robining across due lessons (or optionally freshly completed lessons).
 */
export function buildReviewDeck(
  catalog: Catalog,
  progress: ReviewProgressInput,
  maxQuestions = 5,
  now: Date = new Date(),
  options?: { includeFreshCompleted?: boolean }
): ReviewDeckItem[] {
  if (!Number.isFinite(maxQuestions) || maxQuestions <= 0) return [];
  const cap = Math.floor(maxQuestions);

  let pool: { lesson: PlayableLesson; reason: ReviewReason }[] =
    getDueReviewLessons(catalog, progress, now).map((d) => ({
      lesson: d.lesson,
      reason: d.reason,
    }));

  if (pool.length === 0 && options?.includeFreshCompleted) {
    const seen = new Set<string>();
    const fallback: { lesson: PlayableLesson; reason: ReviewReason }[] = [];
    for (const slug of progress.completed) {
      if (seen.has(slug)) continue;
      seen.add(slug);
      const lesson = catalog.bySlug.get(slug);
      if (isEligibleLesson(lesson)) {
        fallback.push({ lesson, reason: "stale" });
      }
    }
    pool = fallback;
  }

  if (pool.length === 0) return [];

  const perLesson = pool.map(({ lesson, reason }) => {
    const questions = lessonToChallenges(lesson).filter(
      (c): c is QuestionChallenge => isQuestion(c)
    );
    const primarySource =
      lesson.sources.find((s) => s.role === "primary") ??
      lesson.sources.find((s) => s.role !== "family");
    return { lesson, reason, questions, primarySource };
  });

  const maxPerLesson = perLesson.reduce(
    (max, item) => Math.max(max, item.questions.length),
    0
  );

  const deck: ReviewDeckItem[] = [];
  for (let qi = 0; qi < maxPerLesson && deck.length < cap; qi++) {
    for (const entry of perLesson) {
      if (deck.length >= cap) break;
      const challenge = entry.questions[qi];
      if (!challenge) continue;
      deck.push({
        id: `review-${entry.lesson.slug}-q${qi}`,
        lessonSlug: entry.lesson.slug,
        lessonTitle: entry.lesson.title,
        tier: entry.lesson.tier,
        reason: entry.reason,
        primarySource: entry.primarySource,
        challenge,
      });
    }
  }

  return deck;
}
