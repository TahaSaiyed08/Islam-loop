import type { Source } from "@/content/schema";
import type { Challenge } from "@/lib/challenges";
import type { PlayableLesson } from "@/lib/content";

/** Fixed, non-identity arrangements so server and client render the same order. */
const PERMUTATION: Record<number, number[]> = {
  3: [2, 0, 1],
  4: [2, 0, 3, 1],
  5: [3, 1, 4, 0, 2],
};

/** Returns item indices in the (deterministic) scrambled order shown to the learner. */
export function scrambledOrder(n: number): number[] {
  return PERMUTATION[n] ?? Array.from({ length: n }, (_, i) => (i + 1) % n);
}

export function citation(s: Source): string {
  const parts = [s.book, s.locator];
  if (s.key === "QURAN") parts.push(`tr. ${s.translator ?? "Ali Quli Qara'i"}`);
  else
    parts.push(
      s.translator ? `tr. ${s.translator}` : "translator not credited"
    );
  return parts.join(" · ");
}

export const POINTS_PER_CORRECT = 10;

/** Confetti in the site palette (teal, sand, white). */
export const CONFETTI_COLORS = [
  "#0f4a4d",
  "#2f8f92",
  "#e9b765",
  "#c98a2b",
  "#ffffff",
];

const MINIMAL_STOPWORDS = new Set([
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

const EXTENDED_STOPWORDS = new Set([
  ...MINIMAL_STOPWORDS,
  "was",
  "were",
  "be",
  "been",
  "being",
  "these",
  "those",
  "its",
  "it",
  "their",
  "your",
  "our",
  "his",
  "her",
  "who",
  "what",
  "which",
  "when",
  "where",
  "how",
  "why",
  "than",
  "then",
  "so",
  "if",
  "do",
  "does",
  "did",
  "not",
  "no",
  "nor",
  "can",
  "will",
  "would",
  "should",
  "could",
  "may",
  "might",
  "only",
  "own",
  "all",
]);

function contentTokens(text: string, stopwords: Set<string>): string[] {
  const words = text
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc\u02be\u02bf'"`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return Array.from(
    new Set(words.filter((w) => w.length > 1 && !stopwords.has(w)))
  );
}

function hasHighTokenOverlap(
  optTokens: string[],
  hayTokens: Set<string>
): boolean {
  if (optTokens.length === 0) return false;
  let overlap = 0;
  for (const token of optTokens) {
    if (hayTokens.has(token)) overlap++;
  }
  return (
    overlap >= 3 || (overlap >= 2 && overlap / optTokens.length >= 0.5)
  );
}

function ensureSentence(text: string | undefined): string {
  const trimmed = text?.trim() ?? "";
  if (!trimmed) return "";
  return /[.!?]["'\u201d\u2019)]?$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function containsCorrectOption(
  text: string | undefined,
  options: { text: string; correct: boolean }[]
): boolean {
  if (!text) return false;
  const hay = text.trim().toLowerCase();
  const hayMin = new Set(contentTokens(text, MINIMAL_STOPWORDS));
  const hayExt = new Set(contentTokens(text, EXTENDED_STOPWORDS));
  return options.some((o) => {
    if (!o.correct) return false;
    const needle = o.text.trim().toLowerCase();
    if (!needle) return false;
    if (hay.includes(needle)) return true;
    if (/\bnot\s+despair\b/i.test(text) && /\bnot\s+despair\b/i.test(o.text)) {
      return true;
    }
    return (
      hasHighTokenOverlap(contentTokens(o.text, MINIMAL_STOPWORDS), hayMin) ||
      hasHighTokenOverlap(contentTokens(o.text, EXTENDED_STOPWORDS), hayExt)
    );
  });
}

/**
 * Generates an objective-first, spoiler-safe, non-penalizing hint for a
 * question step in a lesson. Never leaks the verbatim correct option.
 */
export function buildLessonHint(
  lesson: PlayableLesson,
  challenge: Exclude<Challenge, { type: "SOURCE" }>
): string {
  if (lesson.isCheckpoint) {
    return challenge.type === "SELECT"
      ? "Recall the core verses and principles across this tier—look for the option closest to the primary texts."
      : "Trace the sequence from beginning to end—spot the opening premise first, then what follows.";
  }

  const src =
    lesson.sources.find((s) => s.role === "primary") ??
    lesson.sources.find((s) => s.role !== "family");

  if (challenge.type === "ORDER") {
    return src
      ? `Look for the starting point first, then trace each step in ${src.book} (${src.locator}).`
      : "Look for the starting point first, then trace what naturally follows step by step.";
  }

  const objective = ensureSentence(lesson.objective);
  if (objective && !containsCorrectOption(objective, challenge.options)) {
    const candidate = src
      ? `Focus on the goal: ${objective} Check ${src.book} (${src.locator}) if needed.`
      : `Focus on the goal: ${objective}`;
    if (!containsCorrectOption(candidate, challenge.options)) return candidate;
  }

  const hook = ensureSentence(lesson.hook);
  if (hook && !containsCorrectOption(hook, challenge.options)) {
    const candidate = src
      ? `Think back to the opening question: ${hook} Check ${src.book} (${src.locator}) if needed.`
      : `Think back to the opening question: ${hook}`;
    if (!containsCorrectOption(candidate, challenge.options)) return candidate;
  }

  const title = ensureSentence(lesson.title);
  if (title && !containsCorrectOption(title, challenge.options)) {
    const candidate = src
      ? `Keep the lesson theme in mind: ${title} Check ${src.book} (${src.locator}) if needed.`
      : `Keep the lesson theme in mind: ${title}`;
    if (!containsCorrectOption(candidate, challenge.options)) return candidate;
  }

  const passageFallback = src
    ? `Look back at ${src.book} (${src.locator}) carefully and match the wording to the passage.`
    : "Look back at the opening passage carefully and choose what matches its plain meaning.";
  if (!containsCorrectOption(passageFallback, challenge.options)) {
    return passageFallback;
  }

  return "Compare each choice carefully against the opening passage.";
}
