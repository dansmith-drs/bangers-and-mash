import type { CriteriaKey } from './types';

export const CRITERIA_ITEMS: ReadonlyArray<{
  key: CriteriaKey;
  label: string;
}> = [
  { key: 'fare', label: 'Fare' },
  { key: 'service', label: 'Service' },
  { key: 'parking', label: 'Parking' },
  { key: 'ambience', label: 'Ambience' },
];

const UK_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function createValidUtcDate(
  year: number,
  monthIndex: number,
  day: number
): Date | null {
  const date = new Date(Date.UTC(year, monthIndex, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== monthIndex ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Parses a spreadsheet reviewDate string into a UTC timestamp (milliseconds since epoch).
 * Supports ISO dates (`YYYY-MM-DD` or ISO timestamps) and UK `DD/MM/YYYY` dates, rejecting
 * invalid calendar dates (such as `2025-02-31`).
 */
export function parseReviewDateTimestamp(
  reviewDate: string | null
): number | null {
  if (!reviewDate) {
    return null;
  }
  const trimmed = reviewDate.trim();
  if (!trimmed) {
    return null;
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(trimmed);
  if (isoMatch) {
    const date = createValidUtcDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
    return date ? date.getTime() : null;
  }

  const ukSlashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (ukSlashMatch) {
    const date = createValidUtcDate(
      Number(ukSlashMatch[3]),
      Number(ukSlashMatch[2]) - 1,
      Number(ukSlashMatch[1])
    );
    return date ? date.getTime() : null;
  }

  return null;
}

/**
 * Formats a spreadsheet reviewDate string into a readable UK date (e.g. "14 February 2025").
 * Handles ISO dates (`YYYY-MM-DD` or ISO timestamps) and UK `DD/MM/YYYY` dates, rejecting
 * invalid calendar dates (such as `2025-02-31`) rather than silently rolling them over.
 */
export function formatReviewDate(reviewDate: string | null): string {
  if (!reviewDate) {
    return 'Date not recorded';
  }
  const trimmed = reviewDate.trim();
  if (!trimmed) {
    return 'Date not recorded';
  }

  const timestamp = parseReviewDateTimestamp(trimmed);
  return timestamp !== null ? UK_DATE_FORMATTER.format(timestamp) : trimmed;
}

/**
 * Validates that a URL uses `http:` or `https:` and returns the normalized URL.
 */
export function getSafeHttpUrl(url: string | null): string | null {
  if (!url) {
    return null;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates that a venue website URL uses `http:` or `https:` and returns the normalized URL.
 */
export function getSafeWebsiteUrl(websiteUrl: string | null): string | null {
  return getSafeHttpUrl(websiteUrl);
}
