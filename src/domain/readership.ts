import type { Venue } from './types';

export const ANALYTICS_WINDOW_DAYS = 30;

const MAX_TOP_REVIEWS = 5;
const MAX_TOP_COUNTRIES = 5;
const INVALID_COUNTRY_CODES = new Set(['XX', 'ZZ', 'T1', 'UK']);

export interface RawAnalyticsAggregateRow {
  key: string;
  pageviews: number;
  visitors: number;
}

export interface RawAnalyticsSnapshot {
  totalVisitors: number;
  totalPageViews: number;
  paths: RawAnalyticsAggregateRow[];
  countries: RawAnalyticsAggregateRow[];
}

export interface TopReadReview {
  venue: Venue;
  views: number;
}

export interface CountryReadership {
  code: string;
  name: string;
  visitors: number;
  sharePercent: number;
}

export interface ElsewhereReadership {
  visitors: number;
  sharePercent: number;
  countryCount: number;
}

export interface LedgerReadership {
  source: 'vercel-analytics' | 'fixture';
  windowDays: number;
  totalVisitors: number;
  totalPageViews: number;
  totalCountries: number;
  topReviews: TopReadReview[];
  topCountries: CountryReadership[];
  elsewhere: ElsewhereReadership | null;
}

export function toNonNegativeInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.round(value);
}

function extractReviewSlug(rawPath: string): string | null {
  const withoutQueryOrHash = rawPath.split(/[?#]/, 1)[0]?.trim() ?? '';
  const normalized = withoutQueryOrHash.replace(/\/+$/, '');
  const match = /^\/reviews\/([^/]+)$/.exec(normalized);
  if (!match) {
    return null;
  }

  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

let cachedRegionDisplayNames: Intl.DisplayNames | null = null;

function getRegionDisplayNames(): Intl.DisplayNames {
  if (!cachedRegionDisplayNames) {
    cachedRegionDisplayNames = new Intl.DisplayNames(['en-GB'], {
      type: 'region',
    });
  }
  return cachedRegionDisplayNames;
}

function resolveCountryName(
  rawCode: string
): { code: string; name: string } | null {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || INVALID_COUNTRY_CODES.has(code)) {
    return null;
  }

  try {
    const name = getRegionDisplayNames().of(code);
    if (!name || name.toUpperCase() === code || /unknown region/i.test(name)) {
      return null;
    }
    return { code, name };
  } catch {
    return null;
  }
}

function computeSharePercent(part: number, total: number): number {
  if (total <= 0 || part <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((part / total) * 1000) / 10);
}

export function shapeLedgerReadership(
  snapshot: RawAnalyticsSnapshot,
  venues: Venue[],
  source: 'vercel-analytics' | 'fixture'
): LedgerReadership | null {
  const totalVisitors = toNonNegativeInt(snapshot.totalVisitors);
  const totalPageViews = toNonNegativeInt(snapshot.totalPageViews);

  if (totalVisitors <= 0) {
    return null;
  }

  const venueBySlug = new Map(venues.map((venue) => [venue.slug, venue]));
  const reviewViewsBySlug = new Map<string, number>();

  for (const row of snapshot.paths) {
    const slug = extractReviewSlug(row.key);
    if (!slug || !venueBySlug.has(slug)) {
      continue;
    }
    const views = toNonNegativeInt(row.pageviews);
    if (views <= 0) {
      continue;
    }
    reviewViewsBySlug.set(slug, (reviewViewsBySlug.get(slug) ?? 0) + views);
  }

  const topReviews: TopReadReview[] = Array.from(reviewViewsBySlug.entries())
    .map(([slug, views]) => ({
      venue: venueBySlug.get(slug)!,
      views,
    }))
    .sort((a, b) => {
      if (b.views !== a.views) {
        return b.views - a.views;
      }
      if (a.venue.rank !== b.venue.rank) {
        return a.venue.rank - b.venue.rank;
      }
      return a.venue.name.localeCompare(b.venue.name);
    })
    .slice(0, MAX_TOP_REVIEWS);

  const countryTotals = new Map<string, { name: string; visitors: number }>();

  for (const row of snapshot.countries) {
    const resolved = resolveCountryName(row.key);
    if (!resolved) {
      continue;
    }
    const visitors = toNonNegativeInt(row.visitors);
    if (visitors <= 0) {
      continue;
    }
    const existing = countryTotals.get(resolved.code);
    if (existing) {
      existing.visitors += visitors;
    } else {
      countryTotals.set(resolved.code, {
        name: resolved.name,
        visitors,
      });
    }
  }

  const sortedCountries = Array.from(countryTotals.entries())
    .map(([code, entry]) => ({
      code,
      name: entry.name,
      visitors: entry.visitors,
    }))
    .sort((a, b) => {
      if (b.visitors !== a.visitors) {
        return b.visitors - a.visitors;
      }
      return a.name.localeCompare(b.name);
    });

  const totalCountryVisitors = sortedCountries.reduce(
    (sum, item) => sum + item.visitors,
    0
  );

  const topCountries: CountryReadership[] = sortedCountries
    .slice(0, MAX_TOP_COUNTRIES)
    .map((item) => ({
      code: item.code,
      name: item.name,
      visitors: item.visitors,
      sharePercent: computeSharePercent(item.visitors, totalCountryVisitors),
    }));

  const remainingCountries = sortedCountries.slice(MAX_TOP_COUNTRIES);
  const elsewhereVisitors = remainingCountries.reduce(
    (sum, item) => sum + item.visitors,
    0
  );

  const elsewhere: ElsewhereReadership | null =
    remainingCountries.length > 0
      ? {
          visitors: elsewhereVisitors,
          sharePercent: computeSharePercent(
            elsewhereVisitors,
            totalCountryVisitors
          ),
          countryCount: remainingCountries.length,
        }
      : null;

  return {
    source,
    windowDays: ANALYTICS_WINDOW_DAYS,
    totalVisitors,
    totalPageViews,
    totalCountries: sortedCountries.length,
    topReviews,
    topCountries,
    elsewhere,
  };
}
