import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseVenuesFromRows } from '@/domain/venues';
import {
  getLedgerReadership,
  type RawAnalyticsSnapshot,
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

  it('joins /reviews/<slug> paths against live Venues, normalizes and deduplicates paths, ignores unknown or non-review paths, and caps at Top 5', async () => {
    const snapshot: RawAnalyticsSnapshot = {
      totalVisitors: 500,
      totalPageViews: 1400,
      paths: [
        { key: '/', total: 600, devices: 300 },
        { key: '/about', total: 120, devices: 80 },
        { key: '/reviews/deleted-pub', total: 450, devices: 200 },
        { key: '/reviews/the-crown/', total: 80, devices: 60 },
        { key: '/reviews/the-crown?utm_source=share', total: 45, devices: 30 },
        { key: '/reviews/the-stag-and-huntsman', total: 210, devices: 170 },
        {
          key: '/reviews/the-royal-standard-of-england',
          total: 125,
          devices: 90,
        },
        { key: '/reviews/the-polecat-inn', total: 95, devices: 75 },
        { key: '/reviews/the-kings-arms', total: 60, devices: 50 },
        { key: '/reviews/the-shoulder-of-mutton', total: 40, devices: 35 },
        { key: '/reviews/the-two-brewers', total: 20, devices: 15 },
      ],
      countries: [{ key: 'GB', total: 1400, devices: 500 }],
    };

    const result = await getLedgerReadership(fixtureVenues, async () => snapshot);

    expect(result?.source).toBe('vercel-analytics');
    // The Crown has 80 + 45 = 125 views, tied with The Royal Standard of England (125).
    // Both are Rank #2; tie-breaker orders alphabetically by Venue name (The Crown before The Royal Standard of England).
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
      paths: [{ key: '/reviews/the-stag-and-huntsman', total: 100, devices: 80 }],
      countries: [
        { key: 'gb', total: 300, devices: 100 },
        { key: 'US', total: 100, devices: 40 },
        { key: 'AU', total: 60, devices: 20 },
        { key: 'CA', total: 40, devices: 15 },
        { key: 'IE', total: 30, devices: 10 },
        { key: 'DE', total: 20, devices: 8 },
        { key: 'FR', total: 15, devices: 5 },
        { key: 'NZ', total: 5, devices: 2 },
        { key: '', total: 30, devices: 20 },
        { key: 'XX', total: 25, devices: 15 },
        { key: 'ZZ', total: 10, devices: 10 },
        { key: 'INVALID', total: 5, devices: 5 },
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
        { key: '/reviews/the-stag-and-huntsman', total: 30, devices: 22 },
        { key: '/reviews/the-crown', total: 15, devices: 10 },
      ],
      countries: [
        { key: 'GB', total: 80, devices: 30 },
        { key: 'IE', total: 15, devices: 10 },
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

  it('fails closed without throwing when the upstream Vercel fetcher rejects or reports zero visits', async () => {
    const failedResult = await getLedgerReadership(fixtureVenues, async () => {
      throw new Error('Vercel Web Analytics request failed with status 402.');
    });
    expect(failedResult).toBeNull();

    const emptyResult = await getLedgerReadership(fixtureVenues, async () => ({
      totalVisitors: 0,
      totalPageViews: 0,
      paths: [],
      countries: [],
    }));
    expect(emptyResult).toBeNull();
  });
});
