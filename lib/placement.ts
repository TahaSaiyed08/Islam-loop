export type PlacementAnswer = { tier: number; correct: boolean };

export type PlacementResult = {
  startTier: number;
  /** Tiers that had questions, and whether every one was answered correctly. */
  tiers: { tier: number; passed: boolean }[];
};

export function maxCatalogTier(tiers: readonly { tier: number }[]): number {
  return tiers.reduce((max, t) => Math.max(max, t.tier), 1);
}

/**
 * Walk the tiers from 1. A tier is passed when every question in it is
 * correct. The first failed tier stops the walk. Tiers with no questions are
 * not assessed and are stepped over. The learner starts at the tier after the
 * last passed tier (or Tier 1 if none), capped at maxTier (defaults to
 * max(10, highest tier in answers) when omitted).
 */
export function computePlacement(
  answers: PlacementAnswer[],
  maxTier?: number
): PlacementResult {
  const tiers = [...new Set(answers.map((a) => a.tier))]
    .sort((a, b) => a - b)
    .map((tier) => ({
      tier,
      passed: answers.filter((a) => a.tier === tier).every((a) => a.correct),
    }));

  let last = 0;
  for (const t of tiers) {
    if (!t.passed) break;
    last = t.tier;
  }
  const cap =
    maxTier !== undefined
      ? Math.max(1, maxTier)
      : Math.max(10, ...tiers.map((t) => t.tier));
  return { startTier: Math.min(last + 1, cap), tiers };
}
