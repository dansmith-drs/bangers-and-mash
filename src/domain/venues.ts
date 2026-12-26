import type { RawSheetRow, Venue } from './types';

function toTrimmedString(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value).trim();
}

function toOptionalString(
  value: string | number | null | undefined
): string | null {
  const trimmed = toTrimmedString(value);
  return trimmed.length > 0 ? trimmed : null;
}

function parseOptionalNumber(
  value: string | number | null | undefined
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function slugifyVenueName(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'venue';
}

function splitReviewParagraphs(writtenReview: string): string[] {
  return writtenReview
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

export function parseVenuesFromRows(rows: RawSheetRow[]): Venue[] {
  const parsed = rows
    .filter((row) => toTrimmedString(row.name).length > 0)
    .map((row) => {
      const name = toTrimmedString(row.name);
      const writtenReview =
        row.writtenReview === null || row.writtenReview === undefined
          ? ''
          : String(row.writtenReview);

      return {
        slug: slugifyVenueName(name),
        name,
        subHeading: toTrimmedString(row.subHeading),
        rank: 1,
        latitude: parseOptionalNumber(row.latitude),
        longitude: parseOptionalNumber(row.longitude),
        websiteUrl: toOptionalString(row.websiteUrl),
        mainImageUrl: toOptionalString(row.mainImageUrl),
        review: {
          overallRating: parseOptionalNumber(row.overallRating) ?? 0,
          criteriaScores: {
            fare: parseOptionalNumber(row.fareScore),
            service: parseOptionalNumber(row.serviceScore),
            parking: parseOptionalNumber(row.parkingScore),
            ambience: parseOptionalNumber(row.ambienceScore),
          },
          writtenReview,
          reviewParagraphs: splitReviewParagraphs(writtenReview),
          reviewDate: toOptionalString(row.reviewDate),
        },
      };
    });

  // Assign unique slugs in a rating-independent order so rating edits never swap permalinks
  const slugOrder = [...parsed].sort((a, b) => {
    const nameDiff = a.name.localeCompare(b.name, 'en-GB');
    if (nameDiff !== 0) {
      return nameDiff;
    }
    return a.subHeading.localeCompare(b.subHeading, 'en-GB');
  });

  const usedSlugs = new Set<string>();
  const assignedSlugs = new Map<(typeof parsed)[number], string>();

  for (const venue of slugOrder) {
    const baseSlug = venue.slug;
    let uniqueSlug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(uniqueSlug);
    assignedSlugs.set(venue, uniqueSlug);
  }

  parsed.sort((a, b) => {
    const ratingDiff = b.review.overallRating - a.review.overallRating;
    if (ratingDiff !== 0) {
      return ratingDiff;
    }
    const nameDiff = a.name.localeCompare(b.name, 'en-GB');
    if (nameDiff !== 0) {
      return nameDiff;
    }
    return a.subHeading.localeCompare(b.subHeading, 'en-GB');
  });

  let currentRank = 1;

  return parsed.map((venue, index) => {
    if (
      index > 0 &&
      venue.review.overallRating !== parsed[index - 1].review.overallRating
    ) {
      currentRank = index + 1;
    }

    return {
      ...venue,
      slug: assignedSlugs.get(venue) ?? venue.slug,
      rank: currentRank,
    };
  });
}
