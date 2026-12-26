import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FIXTURE_SHEET_ROWS } from '@/data/fixtures';
import { parseVenuesFromRows } from '@/domain/venues';
import { createMapLibreMock } from '@/test/maplibre-stub';
import { TouringAtlas } from './TouringAtlas';

// Stub only the MapLibre GL WebGL canvas boundary; AtlasMapCanvas and VenuePlaque run unmocked.
vi.mock('maplibre-gl', () => createMapLibreMock());

describe('TouringAtlas', () => {
  const venues = parseVenuesFromRows(FIXTURE_SHEET_ROWS);

  it('renders the society masthead, tier-toned map rating plaques, and ranked Touring Index entries', () => {
    render(<TouringAtlas venues={venues} source="fixture" />);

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
});
