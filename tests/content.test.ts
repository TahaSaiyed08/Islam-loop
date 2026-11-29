import { describe, expect, it } from "vitest";

import {
  lessonSchema,
  placementQuestionSchema,
  tierFileSchema,
  tierNumberSchema,
} from "@/content/schema";
import { getCatalog } from "@/lib/catalog";
import {
  buildCatalog,
  effectiveStatus,
  isVisible,
  passMark,
} from "@/lib/content";
import { quoteHash } from "@/lib/text";

import { makeLesson, tierFile } from "./helpers";

const none = { questions: [] };

describe("lesson schema", () => {
  it("accepts a complete verified lesson", () => {
    expect(lessonSchema.safeParse(makeLesson()).success).toBe(true);
  });

  it("rejects an invalid lesson (two correct-looking options is impossible: 4 options)", () => {
    const bad = makeLesson({
      questions: [
        {
          type: "select",
          prompt: "q",
          options: ["a", "b", "c", "d"] as never,
          correct: 0,
          explanation: "x",
        },
        {
          type: "select",
          prompt: "q2",
          options: ["a", "b", "c"],
          correct: 3 as never,
          explanation: "x",
        },
      ],
    });
    expect(lessonSchema.safeParse(bad).success).toBe(false);
  });

  it("rejects a PREVIEW lesson with no verification", () => {
    expect(
      lessonSchema.safeParse(makeLesson({ verification: undefined })).success
    ).toBe(false);
  });

  it("rejects a non-Qur'an quote over 25 words", () => {
    const long = Array.from({ length: 26 }, (_, i) => `w${i}`).join(" ");
    const l = makeLesson({
      status: "DRAFT",
      sources: [
        {
          ...makeLesson().sources[0],
          key: "NAHJ",
          locator: "Saying 1",
          quote: long,
        },
      ],
    });
    expect(lessonSchema.safeParse(l).success).toBe(false);
  });

  it("requires an order question for timeline_builder", () => {
    expect(
      lessonSchema.safeParse(makeLesson({ mechanic: "timeline_builder" }))
        .success
    ).toBe(false);
  });

  it("supports tier numbers 11..30 and rejects 0 or 31", () => {
    expect(tierNumberSchema.safeParse(11).success).toBe(true);
    expect(tierNumberSchema.safeParse(30).success).toBe(true);
    expect(tierNumberSchema.safeParse(0).success).toBe(false);
    expect(tierNumberSchema.safeParse(31).success).toBe(false);

    const l14 = makeLesson({ slug: "14.1.1", tier: 14 });
    expect(lessonSchema.safeParse(l14).success).toBe(true);
    expect(tierFileSchema.safeParse(tierFile(14, [l14])).success).toBe(true);
    expect(
      placementQuestionSchema.safeParse({
        id: "p14",
        tier: 14,
        lesson: "14.1.1",
        prompt: "p",
        options: ["a", "b", "c"],
        correct: 0,
        explanation: "e",
      }).success
    ).toBe(true);
  });
});

describe("dynamic catalog", () => {
  it("sorts tier files numerically even past Tier 10", () => {
    const c = buildCatalog(
      [
        tierFile(11, [makeLesson({ slug: "11.1.1", tier: 11 })]),
        tierFile(2, [makeLesson({ slug: "2.1.1", tier: 2 })]),
        tierFile(14, [makeLesson({ slug: "14.1.1", tier: 14 })]),
        tierFile(1, [makeLesson({ slug: "1.1.1", tier: 1 })]),
      ],
      { questions: [] }
    );
    expect(c.tiers.map((t) => t.tier)).toEqual([1, 2, 11, 14]);
  });

  it("loads all real content/tier-*.json files sorted numerically", () => {
    const c = getCatalog();
    expect(c.tiers.length).toBeGreaterThanOrEqual(10);
    const tierNums = c.tiers.map((t) => t.tier);
    const sorted = [...tierNums].sort((a, b) => a - b);
    expect(tierNums).toEqual(sorted);
    expect(c.lessons.length).toBeGreaterThan(0);
  });
});

describe("visibility", () => {
  it("never returns DRAFT lessons", () => {
    const draft = makeLesson({ status: "DRAFT" });
    const c = buildCatalog([tierFile(2, [draft])], { questions: [] });
    expect(c.lessons).toHaveLength(0);
  });

  it("returns PREVIEW and APPROVED lessons", () => {
    const a = makeLesson();
    const b = makeLesson({ slug: "2.1.2", status: "APPROVED" });
    const c = buildCatalog([tierFile(2, [a, b])], { questions: [] });
    expect(c.lessons.map((l) => l.slug)).toEqual(["2.1.1", "2.1.2"]);
  });

  it("drops a lesson back to DRAFT when its quote no longer matches its hash", () => {
    const l = makeLesson();
    l.sources[0].quote = "Read in the Name of your Lord who created it;";
    expect(isVisible(l)).toBe(false);
    expect(effectiveStatus(l)).toBe("DRAFT");
    expect(
      buildCatalog([tierFile(2, [l])], { questions: [] }).lessons
    ).toHaveLength(0);
  });

  it("tolerates curly vs straight apostrophes in the hash", () => {
    const l = makeLesson();
    l.sources[0].quote = "It’s fine";
    l.verification!.quoteHashes = [quoteHash("It's fine")];
    expect(isVisible(l)).toBe(true);
  });

  it("shows a family source only if it verified", () => {
    const fam = {
      ...makeLesson().sources[0],
      role: "family" as const,
      quote: "Other words.",
    };
    const l = makeLesson({ sources: [makeLesson().sources[0], fam] });
    l.verification!.quoteHashes = [quoteHash(l.sources[0].quote), null];
    const c = buildCatalog([tierFile(2, [l])], { questions: [] });
    expect(c.lessons[0].sources).toHaveLength(1);
  });
});

describe("checkpoints", () => {
  const boss = (over = {}) =>
    makeLesson({
      slug: "2.4.3",
      unit: 4,
      title: "Checkpoint",
      mechanic: "boss_checkpoint",
      sources: [],
      ...none,
      verification: { passed: true, checkedAt: "x", quoteHashes: [] },
      ...over,
    });

  it("builds up to 5 questions from the tier's visible lessons", () => {
    const ls = [
      makeLesson(),
      makeLesson({ slug: "2.1.2" }),
      makeLesson({ slug: "2.1.3" }),
    ];
    const c = buildCatalog([tierFile(2, [...ls, boss()])], { questions: [] });
    expect(c.bySlug.get("2.4.3")?.questions).toHaveLength(5);
  });

  it("is hidden when the tier has no visible lessons", () => {
    const c = buildCatalog(
      [tierFile(2, [boss(), makeLesson({ status: "DRAFT" })])],
      { questions: [] }
    );
    expect(c.lessons).toHaveLength(0);
  });

  it("passes at 4 of 5, proportionally for fewer", () => {
    expect(passMark(5)).toBe(4);
    expect(passMark(4)).toBe(4);
    expect(passMark(2)).toBe(2);
    expect(passMark(1)).toBe(1);
  });
});

describe("placement questions", () => {
  it("are hidden unless their lesson is visible", () => {
    const q = (lesson: string) => ({
      id: lesson,
      tier: 2,
      lesson,
      prompt: "p",
      options: ["a", "b", "c"],
      correct: 0,
      explanation: "e",
    });
    const c = buildCatalog(
      [
        tierFile(2, [
          makeLesson(),
          makeLesson({ slug: "2.1.2", status: "DRAFT" }),
        ]),
      ],
      {
        questions: [q("2.1.1"), q("2.1.2")],
      }
    );
    expect(c.placement.map((p) => p.id)).toEqual(["2.1.1"]);
  });
});

describe("Tier 5 adversarial content & schema boundaries", () => {
  it("handles empty catalogs, siteOnly lessons, cross source filtering, and invalid schemas", () => {
    const empty = buildCatalog([], { questions: [] });
    expect(empty.tiers).toEqual([]);
    expect(empty.lessons).toEqual([]);

    const siteOnly = makeLesson({
      slug: "2.1.1",
      sources: [],
      siteOnly: true,
      verification: { passed: true, checkedAt: "2026-11-27", quoteHashes: [] },
    });
    expect(lessonSchema.safeParse(siteOnly).success).toBe(true);
    expect(
      buildCatalog([tierFile(2, [siteOnly])], { questions: [] }).lessons
    ).toHaveLength(1);

    const cross = {
      ...makeLesson().sources[0],
      role: "cross" as const,
      quote: "Cross.",
    };
    const withGoodCross = makeLesson({
      sources: [makeLesson().sources[0], cross],
    });
    withGoodCross.verification!.quoteHashes = [
      quoteHash(withGoodCross.sources[0].quote),
      quoteHash(cross.quote),
    ];
    expect(
      buildCatalog([tierFile(2, [withGoodCross])], { questions: [] }).lessons[0]
        .sources
    ).toHaveLength(2);

    const withBadCross = makeLesson({
      sources: [makeLesson().sources[0], cross],
    });
    withBadCross.verification!.quoteHashes = [
      quoteHash(withBadCross.sources[0].quote),
      null,
    ];
    expect(
      buildCatalog([tierFile(2, [withBadCross])], { questions: [] }).lessons[0]
        .sources
    ).toHaveLength(1);

    const mismatchHash = makeLesson();
    mismatchHash.verification!.quoteHashes = [];
    expect(isVisible(mismatchHash)).toBe(false);

    const failedVerify = makeLesson();
    failedVerify.verification!.passed = false;
    expect(isVisible(failedVerify)).toBe(false);

    expect(() => buildCatalog([{ bad: true }], { questions: [] })).toThrow();

    expect(
      tierFileSchema.safeParse(
        tierFile(2, [makeLesson(), makeLesson({ slug: "2.1.1" })])
      ).success
    ).toBe(false);
    expect(
      tierFileSchema.safeParse(
        tierFile(2, [makeLesson({ slug: "3.1.1", tier: 3 })])
      ).success
    ).toBe(false);

    const orderTooShort = makeLesson({
      mechanic: "timeline_builder",
      questions: [
        {
          type: "order",
          prompt: "Order",
          items: ["a", "b"],
          explanation: "e",
        },
        {
          type: "select",
          prompt: "q",
          options: ["a", "b", "c"],
          correct: 0,
          explanation: "e",
        },
      ],
    });
    expect(lessonSchema.safeParse(orderTooShort).success).toBe(false);

    const orderTooLong = makeLesson({
      mechanic: "timeline_builder",
      questions: [
        {
          type: "order",
          prompt: "Order",
          items: ["1", "2", "3", "4", "5", "6"],
          explanation: "e",
        },
        {
          type: "select",
          prompt: "q",
          options: ["a", "b", "c"],
          correct: 0,
          explanation: "e",
        },
      ],
    });
    expect(lessonSchema.safeParse(orderTooLong).success).toBe(false);

    const tooFewPreview = makeLesson({
      questions: [
        {
          type: "select",
          prompt: "q1",
          options: ["a", "b", "c"],
          correct: 0,
          explanation: "e",
        },
      ],
    });
    expect(lessonSchema.safeParse(tooFewPreview).success).toBe(false);

    const tooManyPreview = makeLesson({
      questions: [1, 2, 3, 4].map((n) => ({
        type: "select" as const,
        prompt: `q${n}`,
        options: ["a", "b", "c"],
        correct: 0,
        explanation: "e",
      })),
    });
    expect(lessonSchema.safeParse(tooManyPreview).success).toBe(false);
  });
});
