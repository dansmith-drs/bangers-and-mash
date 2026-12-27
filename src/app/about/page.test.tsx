import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LedgerReadership } from '@/components/LedgerReadership';
import { FIXTURE_SHEET_ROWS } from '@/data/fixtures';
import { parseVenuesFromRows } from '@/domain/venues';
import AboutPage, { metadata, revalidate } from './page';

describe('AboutPage (/about — Society Charter)', () => {
  beforeEach(() => {
    vi.stubEnv('GOOGLE_SHEETS_ID', '');
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_CREDENTIALS', '');
    vi.stubEnv('VERCEL_TOKEN', '');
    vi.stubEnv('VERCEL_PROJECT_ID', '');
    vi.stubEnv('VERCEL_TEAM_ID', '');
    vi.stubEnv('VERCEL', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('exports Society Charter page metadata and 30-minute ISR revalidation', () => {
    expect(metadata.title).toBe('Society Charter — Bangers and Mash');
    expect(metadata.description).toMatch(/Kevin and Roger/i);
    expect(metadata.description).toMatch(/Buckinghamshire/i);
    expect(revalidate).toBe(1800);
  });

  it('presents Kevin and Roger, the touring remit, and all four Criteria Scores', async () => {
    render(await AboutPage());

    expect(
      screen.getByRole('heading', { level: 1, name: /society charter/i })
    ).toBeInTheDocument();

    const main = screen.getByRole('main');
    expect(
      within(main).getAllByText(/tradition to be preserved/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      within(main).getAllByText(/Kevin and Roger/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      within(main).getByText(/Buckinghamshire and the surrounding counties/i)
    ).toBeInTheDocument();

    // All four Criteria Scores are clearly introduced and explained
    const criteriaSection = within(main).getByRole('region', {
      name: /criteria scores/i,
    });
    expect(
      within(criteriaSection).getByRole('heading', { name: /^fare$/i })
    ).toBeInTheDocument();
    expect(
      within(criteriaSection).getByRole('heading', { name: /^service$/i })
    ).toBeInTheDocument();
    expect(
      within(criteriaSection).getByRole('heading', { name: /^parking$/i })
    ).toBeInTheDocument();
    expect(
      within(criteriaSection).getByRole('heading', { name: /^ambience$/i })
    ).toBeInTheDocument();

    // Explains Overall Rating & competition ranking
    expect(within(main).getByText(/#2.*#2.*#4/)).toBeInTheDocument();
  });

  it('renders primary navigation landmarks and footer with Dan Smith credit and repository link', async () => {
    render(await AboutPage());

    const banner = screen.getByRole('banner');
    const nav = within(banner).getByRole('navigation', {
      name: /primary navigation/i,
    });

    const atlasLink = within(nav).getByRole('link', {
      name: /touring atlas/i,
    });
    expect(atlasLink).toHaveAttribute('href', '/');

    const charterLink = within(nav).getByRole('link', {
      name: /society charter/i,
    });
    expect(charterLink).toHaveAttribute('href', '/about');
    expect(charterLink).toHaveAttribute('aria-current', 'page');

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByText(/Dan Smith/i)).toBeInTheDocument();

    const repoLink = within(footer).getByRole('link', {
      name: /github/i,
    });
    expect(repoLink).toHaveAttribute(
      'href',
      'https://github.com/dansmith-drs/bangers-and-mash'
    );
    expect(repoLink).toHaveAttribute('target', '_blank');
    expect(repoLink).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders the Ledger Readership section with 30-day summary, Top 5 Reviews, and Top 5 countries plus Elsewhere', async () => {
    render(await AboutPage());

    const main = screen.getByRole('main');
    const readershipSection = within(main).getByRole('region', {
      name: /ledger readership/i,
    });

    expect(within(readershipSection).getByText(/last 30 days/i)).toBeInTheDocument();
    expect(within(readershipSection).getByText('1,248')).toBeInTheDocument();
    expect(within(readershipSection).getByText('3,892')).toBeInTheDocument();
    expect(within(readershipSection).getByText('8')).toBeInTheDocument();

    // Top 5 Most-Read Reviews link directly to /reviews/<slug> with Venue name, subHeading, and rating
    const reviewsList = within(readershipSection).getByRole('list', {
      name: /most-read reviews/i,
    });
    const reviewItems = within(reviewsList).getAllByRole('listitem');
    expect(reviewItems).toHaveLength(5);

    const firstReviewLink = within(reviewItems[0]).getByRole('link', {
      name: /the stag & huntsman/i,
    });
    expect(firstReviewLink).toHaveAttribute(
      'href',
      '/reviews/the-stag-and-huntsman'
    );
    expect(within(reviewItems[0]).getByText('Hambleden, Buckinghamshire')).toBeInTheDocument();
    expect(within(reviewItems[0]).getByText('9.2')).toBeInTheDocument();
    expect(within(reviewItems[0]).getByText(/412 views/i)).toBeInTheDocument();

    // Where Readers Visit From shows readable British English country names + Elsewhere rollup
    const countriesList = within(readershipSection).getByRole('list', {
      name: /where readers visit from/i,
    });
    const countryItems = within(countriesList).getAllByRole('listitem');
    expect(countryItems).toHaveLength(6); // Top 5 + Elsewhere

    expect(within(countriesList).getByText('United Kingdom')).toBeInTheDocument();
    expect(within(countriesList).getByText('United States')).toBeInTheDocument();
    expect(within(countriesList).getByText('Australia')).toBeInTheDocument();
    expect(within(countriesList).getByText('Canada')).toBeInTheDocument();
    expect(within(countriesList).getByText('Ireland')).toBeInTheDocument();
    expect(
      within(countriesList).getByText(/Elsewhere \(3 other countries\)/i)
    ).toBeInTheDocument();
    expect(within(countriesList).queryByText(/^GB$/)).not.toBeInTheDocument();
  });

  it('omits the Ledger Readership section cleanly when analytics data is unavailable', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '1');

    render(await AboutPage());

    const main = screen.getByRole('main');
    expect(
      within(main).queryByRole('region', { name: /ledger readership/i })
    ).not.toBeInTheDocument();
  });

  it('renders fewer than 5 reviews and countries cleanly without placeholder rows or Elsewhere', () => {
    const venues = parseVenuesFromRows(FIXTURE_SHEET_ROWS);

    render(
      <LedgerReadership
        readership={{
          source: 'vercel-analytics',
          windowDays: 30,
          totalVisitors: 42,
          totalPageViews: 105,
          totalCountries: 2,
          topReviews: [
            { venue: venues[0], views: 28 },
            { venue: venues[1], views: 14 },
          ],
          topCountries: [
            { code: 'GB', name: 'United Kingdom', visitors: 34, sharePercent: 81 },
            { code: 'IE', name: 'Ireland', visitors: 8, sharePercent: 19 },
          ],
          elsewhere: null,
        }}
      />
    );

    const section = screen.getByRole('region', { name: /ledger readership/i });
    expect(
      within(
        within(section).getByRole('list', { name: /most-read reviews/i })
      ).getAllByRole('listitem')
    ).toHaveLength(2);
    expect(
      within(
        within(section).getByRole('list', { name: /where readers visit from/i })
      ).getAllByRole('listitem')
    ).toHaveLength(2);
    expect(within(section).queryByText(/elsewhere/i)).not.toBeInTheDocument();
  });
});
