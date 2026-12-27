import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RawAnalyticsSnapshot } from '@/domain/readership';
import { parseVenuesFromRows } from '@/domain/venues';
import {
  fetchVercelAnalyticsUncached,
  getLedgerReadership,
  type FetchLike,
} from './analytics-gateway';
import { FIXTURE_SHEET_ROWS } from './fixtures';

const fixtureVenues = parseVenuesFromRows(FIXTURE_SHEET_ROWS);

describe('Vercel Web Analytics gateway seam', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('falls back to deterministic fixture readership data when Vercel credentials are unset in local/test environments', async () => {
    vi.stubEnv('VERCEL_TOKEN', '');
    vi.stubEnv('VERCEL_PROJECT_ID', '');
    vi.stubEnv('VERCEL_TEAM_ID', '');
    vi.stubEnv('VERCEL', '');

    const result = await getLedgerReadership(fixtureVenues);

    expect(result).not.toBeNull();
    expect(result?.source).toBe('fixture');
    expect(result?.windowDays).toBe(30);
    expect(result?.totalVisitors).toBeGreaterThan(0);
    expect(result?.totalPageViews).toBeGreaterThanOrEqual(
      result?.totalVisitors ?? 0
    );
    expect(result?.totalCountries).toBeGreaterThan(5);
    expect(result?.topReviews).toHaveLength(5);
    expect(result?.topCountries).toHaveLength(5);
    expect(result?.elsewhere).not.toBeNull();
    expect(result?.elsewhere?.countryCount).toBe(
      (result?.totalCountries ?? 0) - 5
    );
    expect(
      result?.topReviews.every((entry) =>
        fixtureVenues.some((venue) => venue.slug === entry.venue.slug)
      )
    ).toBe(true);
  });

  it('queries Vercel Web Analytics REST endpoints with by/limit/timeout parameters and parses live response payloads', async () => {
    const requestedUrls: string[] = [];
    const authHeaders: string[] = [];
    const signals: Array<AbortSignal | null | undefined> = [];

    const stubFetch: FetchLike = async (url, init) => {
      requestedUrls.push(url);
      authHeaders.push(
        new Headers(init?.headers).get('Authorization') ?? ''
      );
      signals.push(init?.signal);

      const parsed = new URL(url);
      if (parsed.pathname.endsWith('/visits/count')) {
        return new Response(
          JSON.stringify({
            version: 1,
            data: { pageviews: 920, visitors: 310 },
          }),
          { status: 200 }
        );
      }
      if (parsed.searchParams.get('by') === 'requestPath') {
        return new Response(
          JSON.stringify({
            version: 1,
            data: [
              { requestPath: '/', pageviews: 400, visitors: 220 },
              {
                requestPath: '/reviews/the-stag-and-huntsman',
                pageviews: 180,
                visitors: 140,
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (parsed.searchParams.get('by') === 'country') {
        return new Response(
          JSON.stringify({
            version: 1,
            data: [
              { country: 'GB', pageviews: 700, visitors: 250 },
              { country: 'US', pageviews: 220, visitors: 60 },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response('Not found', { status: 404 });
    };

    const result = await getLedgerReadership(fixtureVenues, () =>
      fetchVercelAnalyticsUncached(
        'test-token',
        'prj_123',
        'team_456',
        stubFetch
      )
    );

    expect(requestedUrls).toHaveLength(3);
    expect(authHeaders).toEqual([
      'Bearer test-token',
      'Bearer test-token',
      'Bearer test-token',
    ]);
    expect(signals.every((signal) => signal instanceof AbortSignal)).toBe(true);

    const parsedUrls = requestedUrls.map((url) => new URL(url));
    const nowMs = Date.now();
    for (const parsed of parsedUrls) {
      expect(parsed.searchParams.get('projectId')).toBe('prj_123');
      expect(parsed.searchParams.get('teamId')).toBe('team_456');
      const sinceParam = parsed.searchParams.get('since');
      const untilParam = parsed.searchParams.get('until');
      expect(sinceParam).toMatch(/T00:00:00\.000Z$/);
      expect(untilParam).toMatch(/T00:00:00\.000Z$/);
      const sinceMs = Date.parse(sinceParam!);
      const untilMs = Date.parse(untilParam!);
      expect(untilMs).toBeGreaterThan(nowMs);
      expect(untilMs - sinceMs).toBe(30 * 24 * 60 * 60 * 1000);
    }

    const aggregateUrls = parsedUrls.filter((u) =>
      u.pathname.endsWith('/visits/aggregate')
    );
    expect(aggregateUrls).toHaveLength(2);
    expect(aggregateUrls.map((u) => u.searchParams.get('by')).sort()).toEqual([
      'country',
      'requestPath',
    ]);
    expect(
      aggregateUrls.every((u) => u.searchParams.get('limit') === '100')
    ).toBe(true);

    expect(result).not.toBeNull();
    expect(result?.source).toBe('vercel-analytics');
    expect(result?.totalVisitors).toBe(310);
    expect(result?.totalPageViews).toBe(920);
    expect(result?.topReviews.map((r) => ({ slug: r.venue.slug, views: r.views }))).toEqual([
      { slug: 'the-stag-and-huntsman', views: 180 },
    ]);
    expect(result?.topCountries).toEqual([
      { code: 'GB', name: 'United Kingdom', visitors: 250, sharePercent: 80.6 },
      { code: 'US', name: 'United States', visitors: 60, sharePercent: 19.4 },
    ]);
  });

  it('joins /reviews/<slug> paths against live Venues, normalizes and deduplicates paths, ignores unknown or non-review paths, and caps at Top 5', async () => {
    const snapshot: RawAnalyticsSnapshot = {
      totalVisitors: 500,
      totalPageViews: 1400,
      paths: [
        { key: '/', pageviews: 600, visitors: 300 },
        { key: '/about', pageviews: 120, visitors: 80 },
        { key: '/reviews/deleted-venue', pageviews: 450, visitors: 200 },
        { key: '/reviews/the-crown/', pageviews: 80, visitors: 60 },
        {
          key: '/reviews/the-crown?utm_source=share',
          pageviews: 45,
          visitors: 30,
        },
        { key: '/reviews/the-stag-and-huntsman', pageviews: 210, visitors: 170 },
        {
          key: '/reviews/the-royal-standard-of-england',
          pageviews: 125,
          visitors: 90,
        },
        { key: '/reviews/the-polecat-inn', pageviews: 95, visitors: 75 },
        { key: '/reviews/the-kings-arms', pageviews: 60, visitors: 50 },
        { key: '/reviews/the-shoulder-of-mutton', pageviews: 40, visitors: 35 },
        { key: '/reviews/the-two-brewers', pageviews: 20, visitors: 15 },
      ],
      countries: [{ key: 'GB', pageviews: 1400, visitors: 500 }],
    };

    const result = await getLedgerReadership(fixtureVenues, async () => snapshot);

    expect(result?.source).toBe('vercel-analytics');
    // The Crown has 80 + 45 = 125 views, tied with The Royal Standard of England (125).
    // Both are Rank #2; tie-breaker orders alphabetically by Venue name.
    expect(
      result?.topReviews.map((entry) => ({
        slug: entry.venue.slug,
        views: entry.views,
      }))
    ).toEqual([
      { slug: 'the-stag-and-huntsman', views: 210 },
      { slug: 'the-crown', views: 125 },
      { slug: 'the-royal-standard-of-england', views: 125 },
      { slug: 'the-polecat-inn', views: 95 },
      { slug: 'the-kings-arms', views: 60 },
    ]);
  });

  it('converts ISO country codes to British English names, filters invalid/empty codes, caps at Top 5, and computes Elsewhere rollup', async () => {
    const snapshot: RawAnalyticsSnapshot = {
      totalVisitors: 250,
      totalPageViews: 600,
      paths: [
        { key: '/reviews/the-stag-and-huntsman', pageviews: 100, visitors: 80 },
      ],
      countries: [
        { key: 'gb', pageviews: 300, visitors: 100 },
        { key: 'US', pageviews: 100, visitors: 40 },
        { key: 'AU', pageviews: 60, visitors: 20 },
        { key: 'CA', pageviews: 40, visitors: 15 },
        { key: 'IE', pageviews: 30, visitors: 10 },
        { key: 'DE', pageviews: 20, visitors: 8 },
        { key: 'FR', pageviews: 15, visitors: 5 },
        { key: 'NZ', pageviews: 5, visitors: 2 },
        { key: '', pageviews: 30, visitors: 20 },
        { key: 'XX', pageviews: 25, visitors: 15 },
        { key: 'ZZ', pageviews: 10, visitors: 10 },
        { key: 'INVALID', pageviews: 5, visitors: 5 },
      ],
    };

    const result = await getLedgerReadership(fixtureVenues, async () => snapshot);

    // Valid country visitors sum: 100 + 40 + 20 + 15 + 10 + 8 + 5 + 2 = 200 across 8 valid countries
    expect(result?.totalCountries).toBe(8);
    expect(result?.topCountries).toEqual([
      { code: 'GB', name: 'United Kingdom', visitors: 100, sharePercent: 50 },
      { code: 'US', name: 'United States', visitors: 40, sharePercent: 20 },
      { code: 'AU', name: 'Australia', visitors: 20, sharePercent: 10 },
      { code: 'CA', name: 'Canada', visitors: 15, sharePercent: 7.5 },
      { code: 'IE', name: 'Ireland', visitors: 10, sharePercent: 5 },
    ]);
    expect(result?.elsewhere).toEqual({
      visitors: 15,
      sharePercent: 7.5,
      countryCount: 3,
    });
  });

  it('returns only available entries without Elsewhere when fewer than 5 reviews or countries have traffic', async () => {
    const snapshot: RawAnalyticsSnapshot = {
      totalVisitors: 40,
      totalPageViews: 95,
      paths: [
        { key: '/reviews/the-stag-and-huntsman', pageviews: 30, visitors: 22 },
        { key: '/reviews/the-crown', pageviews: 15, visitors: 10 },
      ],
      countries: [
        { key: 'GB', pageviews: 80, visitors: 30 },
        { key: 'IE', pageviews: 15, visitors: 10 },
      ],
    };

    const result = await getLedgerReadership(fixtureVenues, async () => snapshot);

    expect(result?.topReviews).toHaveLength(2);
    expect(result?.totalCountries).toBe(2);
    expect(result?.topCountries).toEqual([
      { code: 'GB', name: 'United Kingdom', visitors: 30, sharePercent: 75 },
      { code: 'IE', name: 'Ireland', visitors: 10, sharePercent: 25 },
    ]);
    expect(result?.elsewhere).toBeNull();
  });

  it('fails closed and returns null in deployed Vercel production when credentials are unset', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('VERCEL_TOKEN', '');
    vi.stubEnv('VERCEL_PROJECT_ID', '');

    const result = await getLedgerReadership(fixtureVenues);

    expect(result).toBeNull();
  });

  it('fails closed without throwing when Vercel returns non-OK HTTP responses, rejects, or reports zero visits', async () => {
    const nonOkFetch: FetchLike = async () =>
      new Response(JSON.stringify({ error: 'Payment required' }), {
        status: 402,
      });

    const nonOkResult = await getLedgerReadership(fixtureVenues, () =>
      fetchVercelAnalyticsUncached('test-token', 'prj_123', undefined, nonOkFetch)
    );
    expect(nonOkResult).toBeNull();

    const rejectedResult = await getLedgerReadership(fixtureVenues, async () => {
      throw new Error('Network timeout');
    });
    expect(rejectedResult).toBeNull();

    const emptyResult = await getLedgerReadership(fixtureVenues, async () => ({
      totalVisitors: 0,
      totalPageViews: 0,
      paths: [],
      countries: [],
    }));
    expect(emptyResult).toBeNull();
  });
});
