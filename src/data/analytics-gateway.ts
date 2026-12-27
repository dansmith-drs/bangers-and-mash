import { unstable_cache } from 'next/cache';
import type { Venue } from '@/domain/types';

export const ANALYTICS_REVALIDATE_SECONDS = 1800;
export const ANALYTICS_WINDOW_DAYS = 30;

const MAX_TOP_REVIEWS = 5;
const MAX_TOP_COUNTRIES = 5;
const VERCEL_ANALYTICS_BASE_URL = 'https://api.vercel.com/v1/query/web-analytics';
const INVALID_COUNTRY_CODES = new Set(['XX', 'ZZ', 'T1', 'UK']);

export interface RawAnalyticsAggregateRow {
  key: string;
  total: number;
  devices: number;
}

export interface RawAnalyticsSnapshot {
  totalVisitors: number;
  totalPageViews: number;
  paths: RawAnalyticsAggregateRow[];
  countries: RawAnalyticsAggregateRow[];
}

export type AnalyticsFetcher = () => Promise<RawAnalyticsSnapshot | null>;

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

export const FIXTURE_ANALYTICS_SNAPSHOT: RawAnalyticsSnapshot = {
  totalVisitors: 1248,
  totalPageViews: 3892,
  paths: [
    { key: '/', total: 1420, devices: 820 },
    { key: '/reviews/the-stag-and-huntsman', total: 412, devices: 318 },
    { key: '/reviews/the-royal-standard-of-england', total: 328, devices: 254 },
    { key: '/reviews/the-crown', total: 276, devices: 210 },
    { key: '/reviews/the-polecat-inn', total: 194, devices: 152 },
    { key: '/reviews/the-kings-arms', total: 148, devices: 118 },
    { key: '/reviews/the-shoulder-of-mutton', total: 96, devices: 74 },
    { key: '/about', total: 215, devices: 168 },
  ],
  countries: [
    { key: 'GB', total: 2890, devices: 912 },
    { key: 'US', total: 420, devices: 146 },
    { key: 'AU', total: 210, devices: 74 },
    { key: 'CA', total: 145, devices: 52 },
    { key: 'IE', total: 102, devices: 34 },
    { key: 'DE', total: 54, devices: 14 },
    { key: 'FR', total: 42, devices: 10 },
    { key: 'NZ', total: 29, devices: 6 },
  ],
};

function isDeployedProduction(): boolean {
  return process.env.NODE_ENV === 'production' && Boolean(process.env.VERCEL);
}

function toNonNegativeInt(value: unknown): number {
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

function resolveCountryName(rawCode: string): { code: string; name: string } | null {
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

function shapeLedgerReadership(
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
    const views = toNonNegativeInt(row.total);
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
    const visitors = toNonNegativeInt(row.devices);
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

interface VercelCountResponse {
  total?: number;
  devices?: number;
  pageViews?: number;
  visitors?: number;
}

interface VercelAggregateResponse {
  data?: Array<{
    key?: string;
    total?: number;
    devices?: number;
  }>;
}

async function fetchVercelEndpoint<T>(
  endpoint: string,
  params: URLSearchParams,
  token: string
): Promise<T> {
  const response = await fetch(
    `${VERCEL_ANALYTICS_BASE_URL}/${endpoint}?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    }
  );

  if (!response.ok) {
    throw new Error(
      `Vercel Web Analytics request failed with status ${response.status}.`
    );
  }

  return (await response.json()) as T;
}

function normalizeAggregateRows(
  payload: VercelAggregateResponse
): RawAnalyticsAggregateRow[] {
  if (!Array.isArray(payload.data)) {
    return [];
  }
  return payload.data
    .filter((row): row is { key: string; total?: number; devices?: number } =>
      typeof row?.key === 'string'
    )
    .map((row) => ({
      key: row.key,
      total: toNonNegativeInt(row.total),
      devices: toNonNegativeInt(row.devices),
    }));
}

async function fetchVercelAnalyticsUncached(
  token: string,
  projectId: string,
  teamId?: string
): Promise<RawAnalyticsSnapshot> {
  const until = new Date();
  const since = new Date(
    until.getTime() - ANALYTICS_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const baseParams = new URLSearchParams({
    projectId,
    since: since.toISOString(),
    until: until.toISOString(),
  });
  if (teamId) {
    baseParams.set('teamId', teamId);
  }

  const pathsParams = new URLSearchParams(baseParams);
  pathsParams.set('groupBy', 'requestPath');

  const countriesParams = new URLSearchParams(baseParams);
  countriesParams.set('groupBy', 'country');

  const [countPayload, pathsPayload, countriesPayload] = await Promise.all([
    fetchVercelEndpoint<VercelCountResponse>('visits/count', baseParams, token),
    fetchVercelEndpoint<VercelAggregateResponse>(
      'visits/aggregate',
      pathsParams,
      token
    ),
    fetchVercelEndpoint<VercelAggregateResponse>(
      'visits/aggregate',
      countriesParams,
      token
    ),
  ]);

  return {
    totalVisitors: toNonNegativeInt(
      countPayload.devices ?? countPayload.visitors
    ),
    totalPageViews: toNonNegativeInt(
      countPayload.total ?? countPayload.pageViews
    ),
    paths: normalizeAggregateRows(pathsPayload),
    countries: normalizeAggregateRows(countriesPayload),
  };
}

const fetchVercelAnalyticsCached = unstable_cache(
  async (token: string, projectId: string, teamId?: string) =>
    fetchVercelAnalyticsUncached(token, projectId, teamId),
  ['vercel-web-analytics-30d'],
  { revalidate: ANALYTICS_REVALIDATE_SECONDS }
);

export async function fetchRawAnalyticsFromVercel(): Promise<RawAnalyticsSnapshot | null> {
  const token = process.env.VERCEL_TOKEN?.trim();
  const projectId = process.env.VERCEL_PROJECT_ID?.trim();
  const teamId = process.env.VERCEL_TEAM_ID?.trim() || undefined;

  if (!token || !projectId) {
    return null;
  }

  return fetchVercelAnalyticsCached(token, projectId, teamId);
}

export async function getLedgerReadership(
  venues: Venue[] | Promise<Venue[]>,
  fetcher: AnalyticsFetcher = fetchRawAnalyticsFromVercel
): Promise<LedgerReadership | null> {
  const [resolvedVenues, snapshotOutcome] = await Promise.all([
    Promise.resolve(venues),
    fetcher()
      .then((snapshot) => ({ ok: true as const, snapshot }))
      .catch(() => ({ ok: false as const, snapshot: null })),
  ]);

  if (!snapshotOutcome.ok) {
    return null;
  }

  if (snapshotOutcome.snapshot === null) {
    if (isDeployedProduction()) {
      return null;
    }
    return shapeLedgerReadership(
      FIXTURE_ANALYTICS_SNAPSHOT,
      resolvedVenues,
      'fixture'
    );
  }

  return shapeLedgerReadership(
    snapshotOutcome.snapshot,
    resolvedVenues,
    'vercel-analytics'
  );
}
