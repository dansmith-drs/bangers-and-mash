import {
  CRITERIA_ITEMS,
  parseReviewDateTimestamp,
} from './review-format';
import type { CriteriaKey, CriteriaScores, Venue } from './types';

export type VenueSortMode =
  | 'overall-desc'
  | 'overall-asc'
  | 'fare-desc'
  | 'ambience-desc'
  | 'service-desc'
  | 'parking-desc'
  | 'name-asc'
  | 'name-desc'
  | 'recent';

export type VenueMetricKey = 'overall' | CriteriaKey;

export interface VenueLens {
  key: VenueMetricKey;
  label: string;
  shortLabel: string;
  isCriterion: boolean;
}

export interface VenueSortOption {
  mode: VenueSortMode;
  label: string;
  ariaLabel?: string;
  group: 'general' | 'criteria';
}

export const VENUE_SORT_OPTIONS: readonly VenueSortOption[] = [
  { mode: 'overall-desc', label: 'Best rated', group: 'general' },
  { mode: 'overall-asc', label: 'Lowest rated', group: 'general' },
  { mode: 'recent', label: 'Most recent', group: 'general' },
  { mode: 'name-asc', label: 'A–Z', group: 'general' },
  { mode: 'name-desc', label: 'Z–A', group: 'general' },
  { mode: 'fare-desc', label: 'Fare', ariaLabel: 'Best Fare', group: 'criteria' },
  {
    mode: 'ambience-desc',
    label: 'Ambience',
    ariaLabel: 'Best Ambience',
    group: 'criteria',
  },
  {
    mode: 'service-desc',
    label: 'Service',
    ariaLabel: 'Best Service',
    group: 'criteria',
  },
  {
    mode: 'parking-desc',
    label: 'Parking',
    ariaLabel: 'Best Parking',
    group: 'criteria',
  },
];

const VALID_SORT_MODES = new Set<string>(
  VENUE_SORT_OPTIONS.map((option) => option.mode)
);

export function isVenueSortMode(value: string): value is VenueSortMode {
  return VALID_SORT_MODES.has(value);
}

const OVERALL_LENS: VenueLens = {
  key: 'overall',
  label: 'Overall Rating',
  shortLabel: 'Ovr',
  isCriterion: false,
};

const CRITERIA_LENS_BY_SORT_MODE: Partial<Record<VenueSortMode, VenueLens>> = {
  'fare-desc': {
    key: 'fare',
    label: 'Fare',
    shortLabel: 'Fare',
    isCriterion: true,
  },
  'ambience-desc': {
    key: 'ambience',
    label: 'Ambience',
    shortLabel: 'Amb',
    isCriterion: true,
  },
  'service-desc': {
    key: 'service',
    label: 'Service',
    shortLabel: 'Svc',
    isCriterion: true,
  },
  'parking-desc': {
    key: 'parking',
    label: 'Parking',
    shortLabel: 'Prk',
    isCriterion: true,
  },
};

export function getActiveVenueLens(sortMode: VenueSortMode): VenueLens {
  return CRITERIA_LENS_BY_SORT_MODE[sortMode] ?? OVERALL_LENS;
}

export function getVenueScoreForLens(
  venue: Venue,
  lens: VenueLens
): number | null {
  if (lens.key === 'overall') {
    return venue.review.overallRating;
  }
  return venue.review.criteriaScores[lens.key];
}

export function getVenueLensScore(
  venue: Venue,
  sortMode: VenueSortMode
): number | null {
  return getVenueScoreForLens(venue, getActiveVenueLens(sortMode));
}

function compareByNameAsc(a: Venue, b: Venue): number {
  const nameDiff = a.name.localeCompare(b.name, 'en-GB');
  if (nameDiff !== 0) {
    return nameDiff;
  }
  const subHeadingDiff = a.subHeading.localeCompare(b.subHeading, 'en-GB');
  if (subHeadingDiff !== 0) {
    return subHeadingDiff;
  }
  return a.slug.localeCompare(b.slug, 'en-GB');
}

function compareByOverallDescThenName(a: Venue, b: Venue): number {
  const ratingDiff = b.review.overallRating - a.review.overallRating;
  if (ratingDiff !== 0) {
    return ratingDiff;
  }
  return compareByNameAsc(a, b);
}

function compareNullableDesc(
  aValue: number | null,
  bValue: number | null
): number {
  if (aValue === null && bValue === null) {
    return 0;
  }
  if (aValue === null) {
    return 1;
  }
  if (bValue === null) {
    return -1;
  }
  return bValue - aValue;
}

export function filterAndSortVenues(
  venues: Venue[],
  options: { query: string; sortMode: VenueSortMode }
): Venue[] {
  const normalizedQuery = options.query.trim().toLowerCase();
  const activeLens = getActiveVenueLens(options.sortMode);

  const filtered =
    normalizedQuery.length > 0
      ? venues.filter(
          (venue) =>
            venue.name.toLowerCase().includes(normalizedQuery) ||
            venue.subHeading.toLowerCase().includes(normalizedQuery)
        )
      : [...venues];

  filtered.sort((a, b) => {
    if (activeLens.isCriterion) {
      const scoreDiff = compareNullableDesc(
        getVenueScoreForLens(a, activeLens),
        getVenueScoreForLens(b, activeLens)
      );
      return scoreDiff !== 0
        ? scoreDiff
        : compareByOverallDescThenName(a, b);
    }

    switch (options.sortMode) {
      case 'overall-desc':
        return compareByOverallDescThenName(a, b);

      case 'overall-asc': {
        const ratingDiff = a.review.overallRating - b.review.overallRating;
        return ratingDiff !== 0 ? ratingDiff : compareByNameAsc(a, b);
      }

      case 'name-asc':
        return compareByNameAsc(a, b);

      case 'name-desc':
        return -compareByNameAsc(a, b);

      case 'recent': {
        const dateDiff = compareNullableDesc(
          parseReviewDateTimestamp(a.review.reviewDate),
          parseReviewDateTimestamp(b.review.reviewDate)
        );
        return dateDiff !== 0 ? dateDiff : compareByOverallDescThenName(a, b);
      }

      default:
        return compareByOverallDescThenName(a, b);
    }
  });

  return filtered;
}

export function computeCriteriaAverages(
  venues: readonly Venue[]
): CriteriaScores {
  const averages: CriteriaScores = {
    fare: null,
    service: null,
    parking: null,
    ambience: null,
  };

  for (const { key } of CRITERIA_ITEMS) {
    let sum = 0;
    let count = 0;
    for (const venue of venues) {
      const score = venue.review.criteriaScores[key];
      if (score !== null) {
        sum += score;
        count += 1;
      }
    }
    averages[key] = count > 0 ? Math.round((sum / count) * 10) / 10 : null;
  }

  return averages;
}
