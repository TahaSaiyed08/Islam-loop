import { describe, expect, it } from "vitest";

import { buildCatalog } from "@/lib/content";
import {
  STALE_REVIEW_DAYS,
  buildReviewDeck,
  getDueReviewLessons,
} from "@/lib/review";

import { makeLesson, tierFile } from "./helpers";

function makeReviewCatalog() {
  const missed = makeLesson({ slug: "2.1.1", title: "Missed Lesson" });
  const lowAcc = makeLesson({ slug: "2.1.2", title: "Low Accuracy Lesson" });
  const stale = makeLesson({ slug: "2.1.3", title: "Stale Lesson" });
  const fresh = makeLesson({ slug: "2.2.1", unit: 2, title: "Fresh Lesson" });
  const draft = makeLesson({
    slug: "2.2.2",
    unit: 2,
    title: "Draft Lesson",
    status: "DRAFT",
  });
  const boss = makeLesson({
    slug: "2.4.3",
    unit: 4,
    title: "Checkpoint",
    mechanic: "boss_checkpoint",
    sources: [],
    questions: [],
    verification: { passed: true, checkedAt: "2026-11-24", quoteHashes: [] },
  });

  return buildCatalog(
    [tierFile(2, [missed, lowAcc, stale, fresh, draft, boss])],
    { questions: [] }
  );
}

describe("getDueReviewLessons", () => {
  it("returns empty when no lessons are completed or missed", () => {
    const catalog = makeReviewCatalog();
    expect(
      getDueReviewLessons(catalog, {
        completed: [],
        lessonStats: {},
        missedSlugs: [],
      })
    ).toEqual([]);
  });

  it("orders missed -> low_accuracy -> stale and skips fresh, draft, checkpoint, and unknown slugs", () => {
    const catalog = makeReviewCatalog();
    const now = new Date("2026-11-26T12:00:00.000Z");
    const staleDate = new Date(
      now.getTime() - (STALE_REVIEW_DAYS + 1) * 86_400_000
    ).toISOString();
    const freshDate = new Date(now.getTime() - 60_000).toISOString();

    const due = getDueReviewLessons(
      catalog,
      {
        completed: ["2.2.1", "2.1.3", "2.1.2", "2.4.3", "2.2.2", "9.9.9"],
        missedSlugs: ["2.1.1", "2.2.2"],
        lessonStats: {
          "2.1.1": {
            bestAccuracy: 50,
            attempts: 1,
            lastPracticedAt: freshDate,
          },
          "2.1.2": {
            bestAccuracy: 67,
            attempts: 1,
            lastPracticedAt: freshDate,
          },
          "2.1.3": {
            bestAccuracy: 100,
            attempts: 1,
            lastPracticedAt: staleDate,
          },
          "2.2.1": {
            bestAccuracy: 100,
            attempts: 1,
            lastPracticedAt: freshDate,
          },
        },
      },
      now
    );

    expect(due.map((d) => [d.slug, d.reason])).toEqual([
      ["2.1.1", "missed"],
      ["2.1.2", "low_accuracy"],
      ["2.1.3", "stale"],
    ]);
  });

  it("treats legacy completed lessons without lessonStats as stale", () => {
    const catalog = makeReviewCatalog();
    const due = getDueReviewLessons(catalog, {
      completed: ["2.2.1"],
      lessonStats: {},
      missedSlugs: [],
    });
    expect(due.map((d) => d.slug)).toEqual(["2.2.1"]);
    expect(due[0].reason).toBe("stale");
  });
});

describe("buildReviewDeck", () => {
  it("caps at maxQuestions and round-robins across due lessons", () => {
    const catalog = makeReviewCatalog();
    const now = new Date("2026-11-26T12:00:00.000Z");
    const staleDate = new Date(now.getTime() - 5 * 86_400_000).toISOString();

    const deck5 = buildReviewDeck(
      catalog,
      {
        completed: ["2.1.1", "2.1.2", "2.1.3"],
        missedSlugs: ["2.1.1"],
        lessonStats: {
          "2.1.1": {
            bestAccuracy: 50,
            attempts: 1,
            lastPracticedAt: staleDate,
          },
          "2.1.2": {
            bestAccuracy: 80,
            attempts: 1,
            lastPracticedAt: staleDate,
          },
          "2.1.3": {
            bestAccuracy: 100,
            attempts: 1,
            lastPracticedAt: staleDate,
          },
        },
      },
      5,
      now
    );

    expect(deck5).toHaveLength(5);
    expect(deck5[0].lessonSlug).toBe("2.1.1");
    expect(deck5[1].lessonSlug).toBe("2.1.2");
    expect(deck5[2].lessonSlug).toBe("2.1.3");
    expect(
      deck5.every(
        (item) =>
          item.challenge.type === "SELECT" || item.challenge.type === "ORDER"
      )
    ).toBe(true);

    const deck3 = buildReviewDeck(
      catalog,
      {
        completed: ["2.1.1", "2.1.2"],
        missedSlugs: ["2.1.1"],
        lessonStats: {},
      },
      3,
      now
    );
    expect(deck3).toHaveLength(3);
  });

  it("returns empty for maxQuestions <= 0 and supports includeFreshCompleted fallback", () => {
    const catalog = makeReviewCatalog();
    const now = new Date("2026-11-26T12:00:00.000Z");
    const freshDate = new Date(now.getTime() - 60_000).toISOString();
    const progress = {
      completed: ["2.2.1"],
      missedSlugs: [],
      lessonStats: {
        "2.2.1": { bestAccuracy: 100, attempts: 1, lastPracticedAt: freshDate },
      },
    };

    expect(buildReviewDeck(catalog, progress, 0, now)).toEqual([]);
    expect(buildReviewDeck(catalog, progress, 5, now)).toEqual([]);
    const fallback = buildReviewDeck(catalog, progress, 5, now, {
      includeFreshCompleted: true,
    });
    expect(fallback.map((i) => i.lessonSlug)).toEqual(["2.2.1", "2.2.1"]);
  });

  it("rejects non-finite/negative maxQuestions, skips tampered-hash lessons, handles invalid timestamps, siteOnly, and numeric slug ties", () => {
    const l2 = makeLesson({ slug: "2.1.2", title: "Lesson 2" });
    const l10 = makeLesson({ slug: "2.1.10", title: "Lesson 10" });
    const siteOnly = makeLesson({
      slug: "2.2.1",
      unit: 2,
      title: "Site Only",
      siteOnly: true,
      sources: [],
      verification: { passed: true, checkedAt: "2026-11-24", quoteHashes: [] },
    });
    const tampered = makeLesson({ slug: "2.1.1", title: "Tampered" });
    tampered.sources[0].quote = "Tampered quote text";

    const catalog = buildCatalog([tierFile(2, [tampered, l10, l2, siteOnly])], {
      questions: [],
    });
    const now = new Date("2026-11-26T12:00:00.000Z");

    const due = getDueReviewLessons(
      catalog,
      {
        completed: ["2.1.10", "2.1.2", "2.2.1"],
        missedSlugs: ["2.1.1"],
        lessonStats: {
          "2.1.10": {
            bestAccuracy: 100,
            attempts: 1,
            lastPracticedAt: "2020-01-01T00:00:00Z",
          },
          "2.1.2": {
            bestAccuracy: 100,
            attempts: 1,
            lastPracticedAt: "not-a-date",
          },
          "2.2.1": {
            bestAccuracy: 100,
            attempts: 1,
            lastPracticedAt: "2020-01-01T00:00:00Z",
          },
        },
      },
      now
    );

    expect(due.map((d) => d.slug)).toEqual(["2.1.2", "2.1.10", "2.2.1"]);

    const progress = {
      completed: ["2.2.1", "2.1.2"],
      missedSlugs: [],
      lessonStats: {},
    };
    expect(buildReviewDeck(catalog, progress, Number.NaN, now)).toEqual([]);
    expect(buildReviewDeck(catalog, progress, -1, now)).toEqual([]);
    expect(
      buildReviewDeck(catalog, progress, Number.POSITIVE_INFINITY, now)
    ).toEqual([]);
    expect(buildReviewDeck(catalog, progress, 2.9, now)).toHaveLength(2);

    const siteOnlyDeck = buildReviewDeck(
      catalog,
      { completed: ["2.2.1"], missedSlugs: [], lessonStats: {} },
      5,
      now
    );
    expect(siteOnlyDeck.length).toBeGreaterThan(0);
    expect(siteOnlyDeck[0].primarySource).toBeUndefined();
  });
});
