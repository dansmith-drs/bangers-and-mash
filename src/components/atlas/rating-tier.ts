import type { VenueLens } from '@/domain/venue-query';

export type RatingTier = 'top' | 'mid' | 'low';

export function formatScore(score: number | null): string {
  if (score === null) {
    return '—';
  }
  return Number.isInteger(score) ? score.toFixed(1) : String(score);
}

export function formatLensScorePhrase(
  lens: VenueLens,
  score: number | null,
  overallVerb: 'Overall rating' | 'rated' = 'Overall rating'
): string {
  const formattedScore = formatScore(score);
  if (!lens.isCriterion) {
    return `${overallVerb} ${formattedScore} out of 10`;
  }
  return score !== null
    ? `${lens.label} score ${formattedScore} out of 10`
    : `${lens.label} score not recorded`;
}

export function getRatingTier(score: number | null): RatingTier {
  if (score === null) {
    return 'low';
  }
  if (score >= 8.5) {
    return 'top';
  }
  if (score >= 7.0) {
    return 'mid';
  }
  return 'low';
}

const PLAQUE_TIER_CLASSES: Record<RatingTier, string> = {
  top: 'bg-brass-500 text-umber-900 border-brass-600 shadow-md',
  mid: 'bg-enamel-800 text-atlas-surface border-enamel-950 shadow-md',
  low: 'bg-umber-600 text-atlas-surface border-umber-900 shadow-sm',
};

const PLAQUE_TAIL_CLASSES: Record<RatingTier, string> = {
  top: 'border-t-brass-600',
  mid: 'border-t-enamel-950',
  low: 'border-t-umber-900',
};

const SCORE_BAR_TIER_CLASSES: Record<RatingTier, string> = {
  top: 'bg-brass-500',
  mid: 'bg-enamel-700',
  low: 'bg-umber-600',
};

export function getPlaqueTierClasses(score: number | null): string {
  return PLAQUE_TIER_CLASSES[getRatingTier(score)];
}

export function getPlaqueTailClasses(score: number | null): string {
  return PLAQUE_TAIL_CLASSES[getRatingTier(score)];
}

export function getScoreBarTierClasses(score: number | null): string {
  return SCORE_BAR_TIER_CLASSES[getRatingTier(score)];
}
