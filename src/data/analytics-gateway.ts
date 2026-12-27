import { unstable_cache } from 'next/cache';
import {
  ANALYTICS_WINDOW_DAYS,
  shapeLedgerReadership,
  toNonNegativeInt,
  type LedgerReadership,
  type RawAnalyticsAggregateRow,
  type RawAnalyticsSnapshot,
} from '@/domain/readership';
import type { Venue } from '@/domain/types';
import { FIXTURE_ANALYTICS_SNAPSHOT } from './fixtures';

export const ANALYTICS_REVALIDATE_SECONDS = 1800;

const ANALYTICS_FETCH_TIMEOUT_MS = 8000;
const AGGREGATE_ROW_LIMIT = 100;
const VERCEL_ANALYTICS_BASE_URL =
  'https://api.vercel.com/v1/query/web-analytics';

export type AnalyticsFetcher = () => Promise<RawAnalyticsSnapshot | null>;
export type FetchLike = (
  input: string,
  init?: RequestInit
) => Promise<Response>;

interface VercelCountPayload {
  data?: {
    pageviews?: number;
    visitors?: number;
  };
  pageviews?: number;
  visitors?: number;
}

interface VercelAggregateRow {
  requestPath?: string;
  country?: string;
  key?: string;
  pageviews?: number;
  visitors?: number;
}

interface VercelAggregatePayload {
  data?: VercelAggregateRow[];
}

function isDeployedProduction(): boolean {
  return process.env.NODE_ENV === 'production' && Boolean(process.env.VERCEL);
}

async function fetchVercelEndpoint<T>(
  endpoint: string,
  params: URLSearchParams,
  token: string,
  fetchFn: FetchLike
): Promise<T> {
  const response = await fetchFn(
    `${VERCEL_ANALYTICS_BASE_URL}/${endpoint}?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(ANALYTICS_FETCH_TIMEOUT_MS),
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
  payload: VercelAggregatePayload,
  dimension: 'requestPath' | 'country'
): RawAnalyticsAggregateRow[] {
  if (!Array.isArray(payload.data)) {
    return [];
  }

  const rows: RawAnalyticsAggregateRow[] = [];
  for (const row of payload.data) {
    const rawKey = row?.[dimension] ?? row?.key;
    if (typeof rawKey !== 'string') {
      continue;
    }
    rows.push({
      key: rawKey,
      pageviews: toNonNegativeInt(row.pageviews),
      visitors: toNonNegativeInt(row.visitors),
    });
  }
  return rows;
}

export async function fetchVercelAnalyticsUncached(
  token: string,
  projectId: string,
  teamId?: string,
  fetchFn: FetchLike = fetch
): Promise<RawAnalyticsSnapshot> {
  // Vercel Web Analytics floors `until` to 00:00:00.000Z UTC, so pass tomorrow's
  // UTC midnight to include today's traffic within the 30-day window.
  const now = new Date();
  const until = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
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
  pathsParams.set('by', 'requestPath');
  pathsParams.set('limit', String(AGGREGATE_ROW_LIMIT));

  const countriesParams = new URLSearchParams(baseParams);
  countriesParams.set('by', 'country');
  countriesParams.set('limit', String(AGGREGATE_ROW_LIMIT));

  const [countPayload, pathsPayload, countriesPayload] = await Promise.all([
    fetchVercelEndpoint<VercelCountPayload>(
      'visits/count',
      baseParams,
      token,
      fetchFn
    ),
    fetchVercelEndpoint<VercelAggregatePayload>(
      'visits/aggregate',
      pathsParams,
      token,
      fetchFn
    ),
    fetchVercelEndpoint<VercelAggregatePayload>(
      'visits/aggregate',
      countriesParams,
      token,
      fetchFn
    ),
  ]);

  return {
    totalVisitors: toNonNegativeInt(
      countPayload.data?.visitors ?? countPayload.visitors
    ),
    totalPageViews: toNonNegativeInt(
      countPayload.data?.pageviews ?? countPayload.pageviews
    ),
    paths: normalizeAggregateRows(pathsPayload, 'requestPath'),
    countries: normalizeAggregateRows(countriesPayload, 'country'),
  };
}

const fetchVercelAnalyticsCached = unstable_cache(
  async (token: string, projectId: string, teamId?: string) =>
    fetchVercelAnalyticsUncached(token, projectId, teamId),
  ['vercel-web-analytics-30d-v2'],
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
      .catch((error: unknown) => {
        if (isDeployedProduction()) {
          const message =
            error instanceof Error ? error.message : 'Unknown error';
          console.warn(`[analytics-gateway] ${message}`);
        }
        return { ok: false as const, snapshot: null };
      }),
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
