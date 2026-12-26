const UK_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatValidUtcDate(
  year: number,
  monthIndex: number,
  day: number
): string | null {
  const date = new Date(Date.UTC(year, monthIndex, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== monthIndex ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return UK_DATE_FORMATTER.format(date);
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

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(trimmed);
  if (isoMatch) {
    const formatted = formatValidUtcDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3])
    );
    return formatted ?? trimmed;
  }

  const ukSlashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (ukSlashMatch) {
    const formatted = formatValidUtcDate(
      Number(ukSlashMatch[3]),
      Number(ukSlashMatch[2]) - 1,
      Number(ukSlashMatch[1])
    );
    return formatted ?? trimmed;
  }

  return trimmed;
}

/**
 * Validates that a venue website URL uses `http:` or `https:` and returns the normalized URL.
 */
export function getSafeWebsiteUrl(websiteUrl: string | null): string | null {
  if (!websiteUrl) {
    return null;
  }
  try {
    const parsed = new URL(websiteUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
