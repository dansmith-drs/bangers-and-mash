import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import * as maplibregl from 'maplibre-gl';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FIXTURE_SHEET_ROWS } from '@/data/fixtures';
import { parseVenuesFromRows } from '@/domain/venues';
import type { MapLibreMockController } from '@/test/maplibre-stub';
import { TouringAtlas } from './TouringAtlas';

// Stub only the MapLibre GL WebGL canvas boundary; AtlasMapCanvas, VenuePlaque, and InspectionSheet run unmocked.
vi.mock('maplibre-gl', async () => {
  const { createMapLibreMock } = await import('@/test/maplibre-stub');
  return createMapLibreMock();
});

const mockController = (
  maplibregl as unknown as { __mockController: MapLibreMockController }
).__mockController;

describe('TouringAtlas', () => {
  const venues = parseVenuesFromRows(FIXTURE_SHEET_ROWS);

  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    mockController.reset();
    vi.restoreAllMocks();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('renders the society masthead, tier-toned map rating plaques, and ranked Touring Index entries', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    expect(mockController.workerUrl).toBe('/maplibre-gl-worker.mjs?v=6.23.1');

    expect(
      screen.getByRole('heading', { name: /bangers and mash/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/a tradition to be preserved/i)).toBeInTheDocument();

    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });

    // Every venue with coordinates renders an accessible rating plaque on the map
    const stagPlaque = within(mapRegion).getByRole('button', {
      name: /the stag & huntsman, rated 9\.2 out of 10, ranked #1/i,
    });
    expect(stagPlaque).toHaveTextContent('9.2');
    expect(stagPlaque).toHaveAttribute('data-tier', 'top');

    const polecatPlaque = within(mapRegion).getByRole('button', {
      name: /the polecat inn, rated 8\.1 out of 10, ranked #4/i,
    });
    expect(polecatPlaque).toHaveTextContent('8.1');
    expect(polecatPlaque).toHaveAttribute('data-tier', 'mid');

    const brewersPlaque = within(mapRegion).getByRole('button', {
      name: /the two brewers, rated 6\.4 out of 10, ranked #7/i,
    });
    expect(brewersPlaque).toHaveTextContent('6.4');
    expect(brewersPlaque).toHaveAttribute('data-tier', 'low');

    // Touring Index renders the ranked list of venues
    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const list = within(desktopRail).getByRole('list', {
      name: /ranked venues/i,
    });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(venues.length);
    expect(within(items[0]).getByText('#1')).toBeInTheDocument();
    expect(within(items[0]).getByText('The Stag & Huntsman')).toBeInTheDocument();
  });

  it('allows collapsing and expanding the desktop Touring Index rail and mobile bottom sheet', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const railToggle = screen.getByRole('button', {
      name: /^collapse touring index$/i,
    });
    expect(railToggle).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(railToggle);
    expect(
      screen.getByRole('button', { name: /^expand touring index$/i })
    ).toHaveAttribute('aria-expanded', 'false');

    const sheetToggle = screen.getByRole('button', {
      name: /^expand touring index sheet$/i,
    });
    expect(sheetToggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(sheetToggle);
    expect(
      screen.getByRole('button', { name: /^collapse touring index sheet$/i })
    ).toHaveAttribute('aria-expanded', 'true');
  });

  it('highlights the paired map plaque when hovering or focusing an index entry, and vice versa', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });
    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });

    const crownIndexButton = within(desktopRail).getByRole('button', {
      name: /the crown/i,
    });
    const crownPlaque = within(mapRegion).getByRole('button', {
      name: /the crown, rated 8\.7 out of 10, ranked #2/i,
    });

    expect(crownPlaque).toHaveAttribute('data-highlighted', 'false');
    expect(crownIndexButton).toHaveAttribute('data-highlighted', 'false');

    fireEvent.mouseEnter(crownIndexButton);
    expect(crownPlaque).toHaveAttribute('data-highlighted', 'true');
    expect(crownIndexButton).toHaveAttribute('data-highlighted', 'true');

    fireEvent.mouseLeave(crownIndexButton);
    expect(crownPlaque).toHaveAttribute('data-highlighted', 'false');

    fireEvent.focus(crownPlaque);
    expect(crownIndexButton).toHaveAttribute('data-highlighted', 'true');
    expect(crownPlaque).toHaveAttribute('data-highlighted', 'true');

    fireEvent.blur(crownPlaque);
    expect(crownIndexButton).toHaveAttribute('data-highlighted', 'false');
  });

  it('glides the map camera on venue selection and jumps instantly under reduced motion', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const stagIndexButton = within(desktopRail).getByRole('button', {
      name: /the stag & huntsman/i,
    });

    fireEvent.click(stagIndexButton);

    const easeCalls = mockController.cameraCalls.filter(
      (call) => call.method === 'easeTo'
    );
    expect(easeCalls).toHaveLength(1);
    expect(easeCalls[0].options.center).toEqual([-0.8669, 51.5724]);

    // Now test reduced motion via matchMedia
    mockController.reset();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });
    const polecatPlaque = within(mapRegion).getByRole('button', {
      name: /the polecat inn, rated 8\.1 out of 10, ranked #4/i,
    });
    fireEvent.click(polecatPlaque);

    const jumpCalls = mockController.cameraCalls.filter(
      (call) => call.method === 'jumpTo'
    );
    expect(jumpCalls).toHaveLength(1);
    expect(jumpCalls[0].options.center).toEqual([-0.7331, 51.6948]);
  });

  it('opens the Inspection Sheet with rank, criteria scores, formatted date, website, verbatim review, and permalink', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const stagButton = within(desktopRail).getByRole('button', {
      name: /the stag & huntsman/i,
    });

    fireEvent.click(stagButton);

    const sheet = screen.getByRole('dialog', {
      name: /the stag & huntsman/i,
    });

    expect(
      within(sheet).getByRole('heading', { name: 'The Stag & Huntsman' })
    ).toBeInTheDocument();
    expect(
      within(sheet).getAllByText('Hambleden, Buckinghamshire').length
    ).toBeGreaterThanOrEqual(1);
    expect(within(sheet).getByText(/#1 of 7/i)).toBeInTheDocument();
    expect(within(sheet).getByText('9.2')).toBeInTheDocument();

    // All four criteria scores
    expect(within(sheet).getByText('Fare')).toBeInTheDocument();
    expect(within(sheet).getByText('Service')).toBeInTheDocument();
    expect(within(sheet).getByText('Parking')).toBeInTheDocument();
    expect(within(sheet).getByText('Ambience')).toBeInTheDocument();
    expect(within(sheet).getAllByText('9.5')).toHaveLength(2);
    expect(within(sheet).getByText('9.0')).toBeInTheDocument();
    expect(within(sheet).getByText('8.5')).toBeInTheDocument();

    // Formatted visit date
    expect(within(sheet).getByText(/14 February 2025/i)).toBeInTheDocument();

    // External website link
    const websiteLink = within(sheet).getByRole('link', {
      name: /visit venue website/i,
    });
    expect(websiteLink).toHaveAttribute(
      'href',
      'https://www.thestagandhuntsman.co.uk/'
    );

    // Verbatim writtenReview split into paragraphs
    expect(
      within(sheet).getByText(
        'Tucked in the Hambleden valley, the sausages arrived with a proper crisp snap and a savoury sage finish.'
      )
    ).toBeInTheDocument();
    expect(
      within(sheet).getByText(
        'The mash was whipped with real butter and held its own beneath a glossy red-onion gravy that neither drowned the plate nor needed a second jug.'
      )
    ).toBeInTheDocument();

    // Permalink to /reviews/<slug>
    const permalink = within(sheet).getByRole('link', {
      name: /full review/i,
    });
    expect(permalink).toHaveAttribute('href', '/reviews/the-stag-and-huntsman');

    // Bespoke illustrated fallback when mainImageUrl is missing
    expect(
      within(sheet).getByRole('img', {
        name: /illustrated venue sign for the stag & huntsman/i,
      })
    ).toBeInTheDocument();
  });

  it('gracefully handles missing criteria scores, missing website, and broken mainImageUrl', () => {
    const venuesWithPhoto = venues.map((venue) =>
      venue.slug === 'the-kings-arms'
        ? { ...venue, mainImageUrl: 'https://example.invalid/broken-photo.jpg' }
        : venue
    );

    render(<TouringAtlas venues={venuesWithPhoto} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /the king’s arms/i })
    );

    const sheet = screen.getByRole('dialog', { name: /the king’s arms/i });

    // Missing parking score renders safely
    expect(within(sheet).getByText('Parking')).toBeInTheDocument();
    expect(within(sheet).getByText('—')).toBeInTheDocument();

    // Missing website renders graceful fallback instead of a broken link
    expect(
      within(sheet).queryByRole('link', { name: /visit venue website/i })
    ).not.toBeInTheDocument();
    expect(within(sheet).getByText(/no website listed/i)).toBeInTheDocument();

    // Broken photo triggers bespoke illustrated fallback with no third-party URL
    const photo = within(sheet).getByRole('img', {
      name: /the king’s arms/i,
    });
    fireEvent.error(photo);

    expect(
      within(sheet).getByRole('img', {
        name: /illustrated venue sign for the king’s arms/i,
      })
    ).toBeInTheDocument();
  });

  it('dismisses the Inspection Sheet via Close button and Escape key, returning focus to the trigger', async () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const stagButton = within(desktopRail).getByRole('button', {
      name: /the stag & huntsman/i,
    });

    stagButton.focus();
    fireEvent.click(stagButton);

    const sheet = screen.getByRole('dialog', {
      name: /the stag & huntsman/i,
    });
    const closeButton = within(sheet).getByRole('button', {
      name: /close inspection sheet/i,
    });
    expect(document.activeElement).toBe(closeButton);

    fireEvent.click(closeButton);
    expect(document.activeElement).toBe(stagButton);
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /the stag & huntsman/i })
      ).not.toBeInTheDocument();
    });

    // Re-open from a map plaque and dismiss with Escape
    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });
    const polecatPlaque = within(mapRegion).getByRole('button', {
      name: /the polecat inn, rated 8\.1 out of 10, ranked #4/i,
    });
    polecatPlaque.focus();
    fireEvent.click(polecatPlaque);

    expect(
      screen.getByRole('dialog', { name: /the polecat inn/i })
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.activeElement).toBe(polecatPlaque);
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /the polecat inn/i })
      ).not.toBeInTheDocument();
    });
  });

  it('switches venues directly in a single dialog, preserves focus return, and prevents highlight-clearing races', async () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });

    const stagButton = within(desktopRail).getByRole('button', {
      name: /the stag & huntsman/i,
    });
    const crownButton = within(desktopRail).getByRole('button', {
      name: /the crown/i,
    });
    const crownPlaque = within(mapRegion).getByRole('button', {
      name: /the crown, rated 8\.7 out of 10, ranked #2/i,
    });

    // Blurring Venue A after hovering Venue B does not wipe out Venue B's highlight
    fireEvent.focus(stagButton);
    fireEvent.mouseEnter(crownButton);
    fireEvent.blur(stagButton);
    expect(crownPlaque).toHaveAttribute('data-highlighted', 'true');

    // Switching directly from Venue A to Venue B keeps a single dialog and returns focus to Venue B's trigger
    fireEvent.click(stagButton);
    fireEvent.click(crownButton);

    const dialogs = screen.getAllByRole('dialog');
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]).toHaveAccessibleName(/the crown/i);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(document.activeElement).toBe(crownButton);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('formats UK slash dates and does not silently roll over invalid calendar dates', () => {
    const customVenues = venues.map((venue, index) => {
      if (index === 0) {
        return {
          ...venue,
          review: { ...venue.review, reviewDate: '14/02/2025' },
        };
      }
      if (index === 1) {
        return {
          ...venue,
          review: { ...venue.review, reviewDate: '2025-02-31' },
        };
      }
      return venue;
    });

    render(<TouringAtlas venues={customVenues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });

    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /the stag & huntsman/i })
    );
    expect(screen.getByText('14 February 2025')).toBeInTheDocument();

    fireEvent.click(
      within(desktopRail).getByRole('button', {
        name: /the crown/i,
      })
    );
    expect(screen.getByText('2025-02-31')).toBeInTheDocument();
  });

  it('filters the Touring Index and map plaques in sync on case-insensitive venue search without animating map bounds on keystrokes', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });

    // Clear initial mount fitBounds call so we can assert keystrokes do not re-fit the map
    mockController.cameraCalls.length = 0;

    const searchInput = within(desktopRail).getByRole('searchbox', {
      name: /search venues/i,
    });

    fireEvent.change(searchInput, { target: { value: 'stag' } });

    const list = within(desktopRail).getByRole('list', {
      name: /ranked venues/i,
    });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByText('The Stag & Huntsman')).toBeInTheDocument();

    // Only matching plaque remains on the map
    expect(
      within(mapRegion).getByRole('button', {
        name: /the stag & huntsman/i,
      })
    ).toBeInTheDocument();
    expect(
      within(mapRegion).queryByRole('button', { name: /the crown/i })
    ).not.toBeInTheDocument();

    // Typing in search does not trigger fitBounds camera animation
    expect(
      mockController.cameraCalls.filter((call) => call.method === 'fitBounds')
    ).toHaveLength(0);
  });

  it('renders an on-theme empty state with one-click reset for zero-result searches without marking the input invalid', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });

    const searchInput = within(desktopRail).getByRole('searchbox', {
      name: /search venues/i,
    });

    fireEvent.change(searchInput, { target: { value: 'The Invisible Duck' } });

    expect(searchInput).not.toHaveAttribute('aria-invalid', 'true');
    expect((searchInput as HTMLInputElement).checkValidity()).toBe(true);

    expect(
      within(desktopRail).getByText(/no venues match/i)
    ).toBeInTheDocument();
    expect(
      within(mapRegion).queryAllByRole('button', { name: /ranked #/i })
    ).toHaveLength(0);

    const resetButton = within(desktopRail).getByRole('button', {
      name: /reset search/i,
    });
    fireEvent.click(resetButton);

    expect(searchInput).toHaveValue('');
    expect(document.activeElement).toBe(searchInput);
    const list = within(desktopRail).getByRole('list', {
      name: /ranked venues/i,
    });
    expect(within(list).getAllByRole('listitem')).toHaveLength(venues.length);
    expect(
      within(mapRegion).getAllByRole('button', { name: /ranked #/i })
    ).toHaveLength(venues.length);
  });

  it('supports every sort mode and switches map plaques to the active criteria score lens before reverting to Overall Rating', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });

    const getOrderedVenueNames = () => {
      const list = within(desktopRail).getByRole('list', {
        name: /ranked venues/i,
      });
      return within(list)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('button')?.getAttribute('data-venue-name'));
    };

    // Lowest rated
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^lowest rated$/i })
    );
    expect(getOrderedVenueNames()[0]).toBe('The Two Brewers');

    // A–Z and Z–A
    fireEvent.click(within(desktopRail).getByRole('button', { name: /^a–z$/i }));
    expect(getOrderedVenueNames()[0]).toBe('The Crown');

    fireEvent.click(within(desktopRail).getByRole('button', { name: /^z–a$/i }));
    expect(getOrderedVenueNames()[0]).toBe('The Two Brewers');

    // Most recent
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^most recent$/i })
    );
    expect(getOrderedVenueNames()[0]).toBe('The Stag & Huntsman');
    expect(getOrderedVenueNames()[1]).toBe('The Royal Standard of England');

    // Best Parking: switches map plaques to Parking score and shows active lens indicator
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^best parking$/i })
    );
    expect(getOrderedVenueNames()[0]).toBe('The Polecat Inn');
    expect(getOrderedVenueNames()[6]).toBe('The King’s Arms');

    const lensStatus = within(mapRegion).getByRole('status');
    expect(lensStatus).toHaveTextContent(/parking/i);

    const polecatParkingPlaque = within(mapRegion).getByRole('button', {
      name: /the polecat inn, parking score 9\.0 out of 10, ranked #4/i,
    });
    expect(polecatParkingPlaque).toHaveTextContent('9.0');
    expect(polecatParkingPlaque).toHaveAttribute('data-metric', 'parking');
    expect(polecatParkingPlaque).toHaveAttribute('data-tier', 'top');

    const kingsArmsParkingPlaque = within(mapRegion).getByRole('button', {
      name: /the king’s arms, parking score not recorded, ranked #5/i,
    });
    expect(kingsArmsParkingPlaque).toHaveTextContent('—');

    // Best Ambience
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^best ambience$/i })
    );
    expect(getOrderedVenueNames()[0]).toBe('The Royal Standard of England');
    const royalAmbiencePlaque = within(mapRegion).getByRole('button', {
      name: /the royal standard of england, ambience score 9\.8 out of 10, ranked #2/i,
    });
    expect(royalAmbiencePlaque).toHaveTextContent('9.8');

    // Best Fare
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^best fare$/i })
    );
    expect(getOrderedVenueNames()[0]).toBe('The Stag & Huntsman');
    const stagFarePlaque = within(mapRegion).getByRole('button', {
      name: /the stag & huntsman, fare score 9\.5 out of 10, ranked #1/i,
    });
    expect(stagFarePlaque).toHaveTextContent('9.5');

    // Best Service
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^best service$/i })
    );
    expect(getOrderedVenueNames()[0]).toBe('The Stag & Huntsman');
    const stagServicePlaque = within(mapRegion).getByRole('button', {
      name: /the stag & huntsman, service score 9\.0 out of 10, ranked #1/i,
    });
    expect(stagServicePlaque).toHaveTextContent('9.0');

    // Revert to Best rated (Overall Rating): plaques switch back to Overall Rating and lens status hides
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^best rated$/i })
    );
    expect(within(mapRegion).queryByRole('status')).not.toBeInTheDocument();
    const polecatOverallPlaque = within(mapRegion).getByRole('button', {
      name: /the polecat inn, rated 8\.1 out of 10, ranked #4/i,
    });
    expect(polecatOverallPlaque).toHaveTextContent('8.1');
    expect(polecatOverallPlaque).toHaveAttribute('data-metric', 'overall');
  });

  it('allows reverting the criteria lens from the map banner and preserves active sort when clearing search', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });

    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^best parking$/i })
    );
    const searchInput = within(desktopRail).getByRole('searchbox', {
      name: /search venues/i,
    });
    fireEvent.change(searchInput, { target: { value: 'polecat' } });

    expect(screen.getByText('1 of 7 Venues')).toBeInTheDocument();

    // Clearing search via inline button restores all venues, returns focus to searchbox, and keeps Best Parking active
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^clear search$/i })
    );
    expect(searchInput).toHaveValue('');
    expect(document.activeElement).toBe(searchInput);
    expect(
      within(desktopRail).getByRole('button', { name: /^best parking$/i })
    ).toHaveAttribute('aria-pressed', 'true');

    // Switching sort modes updates plaques in place without unmounting existing marker buttons
    const polecatPlaqueBefore = within(mapRegion).getByRole('button', {
      name: /the polecat inn, parking score 9\.0 out of 10, ranked #4/i,
    });

    // Clicking "Overall" inside the map lens status banner reverts plaques to Overall Rating
    const lensStatus = within(mapRegion).getByRole('status');
    fireEvent.click(within(lensStatus).getByRole('button', { name: /^overall$/i }));

    expect(within(mapRegion).queryByRole('status')).not.toBeInTheDocument();
    expect(
      within(desktopRail).getByRole('button', { name: /^best rated$/i })
    ).toHaveAttribute('aria-pressed', 'true');

    const polecatPlaqueAfter = within(mapRegion).getByRole('button', {
      name: /the polecat inn, rated 8\.1 out of 10, ranked #4/i,
    });
    expect(polecatPlaqueAfter).toBe(polecatPlaqueBefore);
  });

  it('searches Venues by town or village with clear placeholder and zero-result recovery', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const mapRegion = screen.getByRole('region', {
      name: /buckinghamshire touring map/i,
    });

    const searchInput = within(desktopRail).getByRole('searchbox', {
      name: /search venues by name or town/i,
    });
    expect(searchInput).toHaveAttribute(
      'placeholder',
      'Search Venues by name or town…'
    );

    fireEvent.change(searchInput, { target: { value: 'Marlow' } });

    const list = within(desktopRail).getByRole('list', {
      name: /ranked venues/i,
    });
    const items = within(list).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(within(items[0]).getByText('The Two Brewers')).toBeInTheDocument();
    expect(
      within(mapRegion).getByRole('button', { name: /the two brewers/i })
    ).toBeInTheDocument();
    expect(
      within(mapRegion).queryByRole('button', { name: /the stag & huntsman/i })
    ).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'Nowhereville' } });
    expect(
      within(desktopRail).getByText(/venue or town matching that search/i)
    ).toBeInTheDocument();
  });

  it('renders compact single-line criteria lens labels and clarifies overall rank when a criterion lens is active', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });

    // Visible chip labels are compact so all four fit on one row, while accessible names stay descriptive
    const fareButton = within(desktopRail).getByRole('button', {
      name: /^best fare$/i,
    });
    const ambienceButton = within(desktopRail).getByRole('button', {
      name: /^best ambience$/i,
    });
    const serviceButton = within(desktopRail).getByRole('button', {
      name: /^best service$/i,
    });
    const parkingButton = within(desktopRail).getByRole('button', {
      name: /^best parking$/i,
    });

    expect(fareButton).toHaveTextContent(/^Fare$/);
    expect(ambienceButton).toHaveTextContent(/^Ambience$/);
    expect(serviceButton).toHaveTextContent(/^Service$/);
    expect(parkingButton).toHaveTextContent(/^Parking$/);

    // Activate Parking lens: top entry (#4 overall) clearly signals its Overall Rank
    fireEvent.click(parkingButton);

    const list = within(desktopRail).getByRole('list', {
      name: /ranked venues/i,
    });
    const firstItem = within(list).getAllByRole('listitem')[0];
    expect(within(firstItem).getByText('The Polecat Inn')).toBeInTheDocument();
    expect(
      within(firstItem).getByRole('button', {
        name: /overall rank #4.*the polecat inn/i,
      })
    ).toBeInTheDocument();
    expect(firstItem).toHaveTextContent(/overall rank #4/i);
  });

  it('renders tier-coloured Criteria Scores bars with stable county-average ticks in the Inspection Sheet', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });

    // Filter the index to a single venue first to prove county averages stay based on ALL recorded venues
    const searchInput = within(desktopRail).getByRole('searchbox', {
      name: /search venues by name or town/i,
    });
    fireEvent.change(searchInput, { target: { value: 'Marlow' } });

    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /the two brewers/i })
    );

    const sheet = screen.getByRole('dialog', { name: /the two brewers/i });
    expect(
      within(sheet).getByText(/tick marks county average/i)
    ).toBeInTheDocument();

    // Two Brewers: fare 6.2 (low), service 6.8 (low), parking 5.5 (low), ambience 7.2 (mid)
    // County averages across all 7 venues: fare 8.0, service 8.1, parking 7.7 (6 recorded), ambience 8.4
    expect(
      within(sheet).getByLabelText(
        /fare score 6\.2 out of 10, county average 8\.0/i
      )
    ).toBeInTheDocument();
    expect(
      within(sheet).getByLabelText(
        /parking score 5\.5 out of 10, county average 7\.7/i
      )
    ).toBeInTheDocument();
    expect(
      within(sheet).getByLabelText(
        /ambience score 7\.2 out of 10, county average 8\.4/i
      )
    ).toBeInTheDocument();

    const fareBar = sheet.querySelector('[data-criteria-bar="fare"]');
    const ambienceBar = sheet.querySelector('[data-criteria-bar="ambience"]');
    expect(fareBar).toHaveAttribute('data-tier', 'low');
    expect(ambienceBar).toHaveAttribute('data-tier', 'mid');

    const parkingTick = sheet.querySelector('[data-benchmark-tick="parking"]');
    expect(parkingTick).toHaveAttribute('data-average', '7.7');

    // Clear search and switch to top-tier and missing-score venues
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /^clear search$/i })
    );
    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /the stag & huntsman/i })
    );
    expect(
      sheet.querySelector('[data-criteria-bar="fare"]')
    ).toHaveAttribute('data-tier', 'top');

    fireEvent.click(
      within(desktopRail).getByRole('button', { name: /the king’s arms/i })
    );
    expect(
      sheet.querySelector('[data-criteria-bar="parking"]')
    ).toHaveAttribute('data-tier', 'unrecorded');
    expect(
      within(sheet).getByLabelText(
        /parking score not recorded, county average 7\.7/i
      )
    ).toHaveTextContent('—');
  });
});
