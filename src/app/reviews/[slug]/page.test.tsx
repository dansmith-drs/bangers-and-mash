import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('next/navigation', () => ({
  notFound: notFoundMock,
}));

import ReviewPage, {
  generateMetadata,
  generateStaticParams,
  revalidate,
} from './page';

describe('ReviewPage (/reviews/[slug])', () => {
  beforeEach(() => {
    vi.stubEnv('GOOGLE_SHEETS_ID', '');
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_CREDENTIALS', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    notFoundMock.mockClear();
  });

  it('exports ISR revalidation matching the 300s data layer and static params for all venues', async () => {
    expect(revalidate).toBe(300);

    const params = await generateStaticParams();
    expect(params.length).toBeGreaterThanOrEqual(6);
    expect(params).toContainEqual({ slug: 'the-stag-and-huntsman' });
    expect(params).toContainEqual({ slug: 'the-kings-arms' });
  });

  it('renders the full review details, criteria scores, verbatim paragraphs, and return link to the atlas', async () => {
    const element = await ReviewPage({
      params: Promise.resolve({ slug: 'the-stag-and-huntsman' }),
    });
    render(element);

    expect(
      screen.getByRole('heading', { level: 1, name: 'The Stag & Huntsman' })
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByText('Hambleden, Buckinghamshire')
        .some((el) => el.getAttribute('aria-hidden') !== 'true')
    ).toBe(true);
    expect(screen.getByText(/Rank #1 of 7/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/overall rating 9\.2 out of 10/i)
    ).toBeInTheDocument();

    // All four Criteria Scores with county-average benchmark ticks
    expect(
      screen.getByLabelText(/fare score 9\.5 out of 10, county average 8\.0/i)
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(
        /service score 9\.0 out of 10, county average 8\.1/i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(
        /parking score 8\.5 out of 10, county average 7\.7/i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(
        /ambience score 9\.5 out of 10, county average 8\.4/i
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/tick marks county average/i)).toBeInTheDocument();
    expect(
      document.querySelector('[data-criteria-bar="fare"]')
    ).toHaveAttribute('data-tier', 'top');
    expect(
      document.querySelector('[data-benchmark-tick="parking"]')
    ).toHaveAttribute('data-average', '7.7');

    // Formatted visit date and website link
    expect(screen.getByText('14 February 2025')).toBeInTheDocument();
    const websiteLink = screen.getByRole('link', {
      name: /visit venue website/i,
    });
    expect(websiteLink).toHaveAttribute(
      'href',
      'https://www.thestagandhuntsman.co.uk/'
    );

    // Bespoke fallback artwork when mainImageUrl is empty
    expect(
      screen.getByRole('img', {
        name: /illustrated venue sign for the stag & huntsman/i,
      })
    ).toBeInTheDocument();

    // Verbatim writtenReview paragraphs (normalized from \\n\\n)
    expect(
      screen.getByText(
        /Tucked in the Hambleden valley, the sausages arrived with a proper crisp snap/i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /The mash was whipped with real butter and held its own beneath a glossy red-onion gravy/i
      )
    ).toBeInTheDocument();

    // Primary navigation and footer landmarks
    const banner = screen.getByRole('banner');
    const nav = within(banner).getByRole('navigation', {
      name: /primary navigation/i,
    });
    expect(
      within(nav).getByRole('link', { name: /touring atlas/i })
    ).toHaveAttribute('href', '/');
    expect(
      within(nav).getByRole('link', { name: /society charter/i })
    ).toHaveAttribute('href', '/about');

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByText(/Dan Smith/i)).toBeInTheDocument();
    expect(
      within(footer).getByRole('link', { name: /github/i })
    ).toHaveAttribute('href', 'https://github.com/dansmith-drs/bangers-and-mash');

    // Clear return link to the touring atlas
    const atlasLinks = screen.getAllByRole('link', {
      name: /touring atlas/i,
    });
    expect(atlasLinks.length).toBeGreaterThanOrEqual(1);
    expect(atlasLinks[0]).toHaveAttribute('href', '/');
  });

  it('generates accurate per-venue title, description, and Open Graph metadata', async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'the-stag-and-huntsman' }),
    });

    expect(metadata.title).toBe('The Stag & Huntsman — Bangers and Mash');
    expect(metadata.description).toContain('The Stag & Huntsman');
    expect(metadata.description).toContain('9.2');

    expect(metadata.openGraph).toMatchObject({
      title: 'The Stag & Huntsman — Bangers and Mash',
      type: 'article',
      url: '/reviews/the-stag-and-huntsman',
      siteName: 'Bangers and Mash',
    });
    expect(metadata.openGraph?.description).toBe(metadata.description);
  });

  it('triggers Next.js 404 handling for unknown slugs without throwing unexpected errors', async () => {
    await expect(
      ReviewPage({
        params: Promise.resolve({ slug: 'the-nonexistent-duck' }),
      })
    ).rejects.toThrow('NEXT_NOT_FOUND');
    expect(notFoundMock).toHaveBeenCalledTimes(1);

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'the-nonexistent-duck' }),
    });
    expect(metadata.title).toMatch(/not found/i);
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('handles missing criteria scores, website URLs, and photos gracefully without crashing', async () => {
    const element = await ReviewPage({
      params: Promise.resolve({ slug: 'the-kings-arms' }),
    });
    render(element);

    expect(
      screen.getByRole('heading', { level: 1, name: 'The King’s Arms' })
    ).toBeInTheDocument();

    // Missing Parking score degrades cleanly to an em-dash and accessible label
    const missingParking = screen.getByLabelText(/parking score not recorded/i);
    expect(missingParking).toHaveTextContent('—');

    // Present scores still render accurately
    expect(
      screen.getByLabelText(/fare score 7\.5 out of 10/i)
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/service score 7\.8 out of 10/i)
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/ambience score 8\.4 out of 10/i)
    ).toBeInTheDocument();

    // Missing website fallback
    expect(screen.getByText('No website listed')).toBeInTheDocument();
    expect(
      screen.queryByRole('link', { name: /visit venue website/i })
    ).not.toBeInTheDocument();

    // Bespoke illustrated fallback when mainImageUrl is blank
    expect(
      screen.getByRole('img', {
        name: /illustrated venue sign for the king’s arms/i,
      })
    ).toBeInTheDocument();

    // Metadata omits openGraph.images when no mainImageUrl is set
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: 'the-kings-arms' }),
    });
    expect(metadata.title).toBe('The King’s Arms — Bangers and Mash');
    expect(metadata.openGraph).not.toHaveProperty('images');
  });
});
