import { describe, expect, it } from "vitest";

import { findBanned } from "@/lib/banned";
import { getCatalog } from "@/lib/catalog";
import { isQuestion, lessonToChallenges } from "@/lib/challenges";
import { buildLessonHint, citation, scrambledOrder } from "@/lib/lesson-ui";

const STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "of",
  "to",
  "and",
  "or",
  "in",
  "on",
  "for",
  "is",
  "are",
  "with",
  "that",
  "this",
  "by",
  "from",
  "as",
  "at",
  "into",
  "one",
  "another",
]);

function contentTokens(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u02be\u02bf'"`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return Array.from(
    new Set(words.filter((w) => w.length > 1 && !STOPWORDS.has(w)))
  );
}

describe("buildLessonHint", () => {
  it("produces non-empty, properly punctuated, spoiler-safe, banned-term-free hints for all visible lessons", () => {
    const catalog = getCatalog();
    expect(catalog.lessons.length).toBeGreaterThan(0);

    for (const lesson of catalog.lessons) {
      const questions = lessonToChallenges(lesson).filter(isQuestion);
      for (const q of questions) {
        const hint = buildLessonHint(lesson, q);
        expect(hint.trim().length, `Empty hint for ${q.id}`).toBeGreaterThan(0);
        expect(findBanned(hint), `Banned term in hint for ${q.id}`).toBeNull();
        expect(
          /[a-z0-9]\s+Check\s+/i.test(hint),
          `Missing terminal punctuation before Check in ${q.id}: "${hint}"`
        ).toBe(false);

        if (q.type === "SELECT") {
          const correct = q.options.find((o) => o.correct);
          expect(correct).toBeDefined();
          if (correct) {
            expect(
              hint.toLowerCase().includes(correct.text.trim().toLowerCase()),
              `Hint for ${q.id} leaked correct option "${correct.text}"`
            ).toBe(false);

            const optTokens = contentTokens(correct.text);
            const hintTokenSet = new Set(contentTokens(hint));
            const overlap = optTokens.filter((t) => hintTokenSet.has(t));
            const hasMultiTokenLeak =
              overlap.length >= 2 && overlap.length / optTokens.length >= 0.5;
            expect(
              hasMultiTokenLeak,
              `Hint for ${q.id} leaked keywords [${overlap.join(", ")}] from "${correct.text}": "${hint}"`
            ).toBe(false);
          }
        }
      }
    }
  });

  it("normalizes missing terminal punctuation and falls back cleanly on multi-keyword and negative-imperative spoilers", () => {
    const base = getCatalog().lessons.find((l) => !l.isCheckpoint);
    expect(base).toBeDefined();
    if (!base) return;

    const synthetic = {
      ...base,
      title: "God Commands Justice",
      hook: "Why might justice and kindness be named side by side?",
      objective:
        "Name justice, kindness and generosity together without a period",
    };

    const hint1 = buildLessonHint(synthetic, {
      id: "syn-1",
      type: "SELECT",
      question: "What does the verse enjoin?",
      options: [
        {
          id: 1,
          text: "Justice, kindness, and generosity to kin",
          correct: true,
        },
        { id: 2, text: "Silence only", correct: false },
      ],
      explanation: "Test",
    });
    expect(/[a-z0-9]\s+Check\s+/i.test(hint1)).toBe(false);
    expect(hint1).toContain(
      "Keep the lesson theme in mind: God Commands Justice."
    );

    const hint2 = buildLessonHint(
      {
        ...base,
        title: "Turning Back",
        hook: "When you have fallen short, is the door still open?",
        objective: "Understand repentance as returning, not despair",
      },
      {
        id: "syn-2",
        type: "SELECT",
        question: "What does the verse command?",
        options: [
          {
            id: 1,
            text: "Do not despair of the mercy of Allah",
            correct: true,
          },
          { id: 2, text: "Give up hope", correct: false },
        ],
        explanation: "Test",
      }
    );
    expect(/[a-z0-9]\s+Check\s+/i.test(hint2)).toBe(false);
    expect(hint2.toLowerCase()).not.toContain("not despair");
    expect(hint2).toContain(
      "When you have fallen short, is the door still open?"
    );

    const hint3 = buildLessonHint(
      {
        ...base,
        objective: "Recognise God's nearness to the one who calls",
      },
      {
        id: "syn-3",
        type: "SELECT",
        question: "What is promised?",
        options: [
          { id: 1, text: "An answer to every prayer", correct: true },
          { id: 2, text: "Distance", correct: false },
        ],
        explanation: "Test",
      }
    );
    expect(hint3).toContain("the one who calls. Check ");
  });

  it("scrambledOrder produces valid non-identity permutations for n >= 2 and citation handles uncredited translators", () => {
    expect(scrambledOrder(0)).toEqual([]);
    expect(scrambledOrder(1)).toEqual([0]);
    for (const n of [2, 3, 4, 5, 6]) {
      const perm = scrambledOrder(n);
      expect([...perm].sort((a, b) => a - b)).toEqual(
        Array.from({ length: n }, (_, i) => i)
      );
      expect(perm).not.toEqual(Array.from({ length: n }, (_, i) => i));
    }

    expect(
      citation({
        key: "MESSAGE",
        role: "primary",
        book: "The Message",
        locator: "Ch. 9",
        url: "https://www.al-islam.org/x",
        quote: "q",
      })
    ).toBe("The Message · Ch. 9 · translator not credited");
  });

  it("builds safe hints for checkpoints, ORDER challenges, siteOnly lessons, and full-fallback suppression", () => {
    const catalog = getCatalog();
    const regular = catalog.lessons.find((l) => !l.isCheckpoint && !l.siteOnly);
    const checkpoint = catalog.lessons.find((l) => l.isCheckpoint);
    const siteOnly = catalog.lessons.find((l) => l.siteOnly);
    expect(regular).toBeDefined();
    expect(checkpoint).toBeDefined();
    expect(siteOnly).toBeDefined();
    if (!regular || !checkpoint || !siteOnly) return;

    const cpSelect = buildLessonHint(checkpoint, {
      id: "cp-s",
      type: "SELECT",
      question: "q",
      options: [
        { id: 1, text: "Option A", correct: true },
        { id: 2, text: "Option B", correct: false },
      ],
      explanation: "e",
    });
    expect(cpSelect).toContain("core verses");

    const cpOrder = buildLessonHint(checkpoint, {
      id: "cp-o",
      type: "ORDER",
      question: "q",
      items: ["first", "second", "third"],
      explanation: "e",
    });
    expect(cpOrder).toContain("sequence");

    const regOrder = buildLessonHint(regular, {
      id: "reg-o",
      type: "ORDER",
      question: "q",
      items: ["first", "second", "third"],
      explanation: "e",
    });
    expect(regOrder).toContain("starting point");

    const siteOrder = buildLessonHint(siteOnly, {
      id: "site-o",
      type: "ORDER",
      question: "q",
      items: ["first", "second", "third"],
      explanation: "e",
    });
    expect(siteOrder).toContain("starting point");

    const siteSelect = buildLessonHint(siteOnly, {
      id: "site-s",
      type: "SELECT",
      question: "q",
      options: [
        { id: 1, text: "Unrelated choice", correct: true },
        { id: 2, text: "Other", correct: false },
      ],
      explanation: "e",
    });
    expect(siteSelect.length).toBeGreaterThan(0);

    const leakedAll = buildLessonHint(
      {
        ...siteOnly,
        title: "Alpha Beta Gamma",
        hook: "Alpha Beta Gamma?",
        objective: "Alpha Beta Gamma.",
      },
      {
        id: "leak-all",
        type: "SELECT",
        question: "q",
        options: [
          { id: 1, text: "Alpha Beta Gamma", correct: true },
          { id: 2, text: "Other", correct: false },
        ],
        explanation: "e",
      }
    );
    expect(leakedAll).not.toContain("Alpha Beta Gamma");
    expect(leakedAll).toContain("opening passage");
  });
});
