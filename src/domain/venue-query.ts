import { parseReviewDateTimestamp } from './review-format';
import type { CriteriaKey, Venue } from './types';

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
  group: 'general' | 'criteria';
}

export const VENUE_SORT_OPTIONS: readonly VenueSortOption[] = [
  { mode: 'overall-desc', label: 'Best rated', group: 'general' },
  { mode: 'overall-asc', label: 'Lowest rated', group: 'general' },
  { mode: 'recent', label: 'Most recent', group: 'general' },
  { mode: 'name-asc', label: 'A–Z', group: 'general' },
  { mode: 'name-desc', label: 'Z–A', group: 'general' },
  { mode: 'fare-desc', label: 'Best Fare', group: 'criteria' },
  { mode: 'ambience-desc', label: 'Best Ambience', group: 'criteria' },
  { mode: 'service-desc', label: 'Best Service', group: 'criteria' },
  { mode: 'parking-desc', label: 'Best Parking', group: 'criteria' },
];

const OVERALL_LENS: VenueLens = {
  key: 'overall',
  label: 'Overall Rating',
  shortLabel: 'Ovr',
  isCriterion: false,
};

const CRITERIA_LENSES: Record<CriteriaKey, VenueLens> = {
  fare: {
    key: 'fare',
    label: 'Fare',
    shortLabel: 'Fare',
    isCriterion: true,
  },
  ambience: {
    key: 'ambience',
    label: 'Ambience',
    shortLabel: 'Amb',
    isCriterion: true,
  },
  service: {
    key: 'service',
    label: 'Service',
    shortLabel: 'Svc',
    isCriterion: true,
  },
  parking: {
    key: 'parking',
    label: 'Parking',
    shortLabel: 'Prk',
    isCriterion: true,
  },
};

export function getActivePlaqueLens(sortMode: VenueSortMode): VenueLens {
  switch (sortMode) {
    case 'fare-desc':
      return CRITERIA_LENSES.fare;
    case 'ambience-desc':
      return CRITERIA_LENSES.ambience;
    case 'service-desc':
      return CRITERIA_LENSES.service;
    case 'parking-desc':
      return CRITERIA_LENSES.parking;
    default:
      return OVERALL_LENS;
  }
}

export function getVenueLensScore(
  venue: Venue,
  sortMode: VenueSortMode
): number | null {
  const lens = getActivePlaqueLens(sortMode);
  if (lens.key === 'overall') {
    return venue.review.overallRating;
  }
  return venue.review.criteriaScores[lens.key];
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

  const filtered =
    normalizedQuery.length > 0
      ? venues.filter((venue) =>
          venue.name.toLowerCase().includes(normalizedQuery)
        )
      : [...venues];

  filtered.sort((a, b) => {
    switch (options.sortMode) {
      case 'overall-desc':
        return compareByOverallDescThenName(a, b);

      case 'overall-asc': {
        const ratingDiff = a.review.overallRating - b.review.overallRating;
        return ratingDiff !== 0 ? ratingDiff : compareByNameAsc(a, b);
      }

      case 'fare-desc':
      case 'ambience-desc':
      case 'service-desc':
      case 'parking-desc': {
        const scoreDiff = compareNullableDesc(
          getVenueLensScore(a, options.sortMode),
          getVenueLensScore(b, options.sortMode)
        );
        return scoreDiff !== 0
          ? scoreDiff
          : compareByOverallDescThenName(a, b);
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
    }
  });

  return filtered;
}
