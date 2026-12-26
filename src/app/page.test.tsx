import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMapLibreMock } from '@/test/maplibre-stub';
import HomePage from './page';

vi.mock('maplibre-gl', () => createMapLibreMock());

describe('HomePage (/)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders the map-first touring atlas and ranked venues from the spreadsheet data layer', async () => {
    vi.stubEnv('GOOGLE_SHEETS_ID', '');
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_CREDENTIALS', '');

    const element = await HomePage();
    render(element);

    expect(
      screen.getByRole('heading', { name: /bangers and mash/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: /buckinghamshire touring map/i })
    ).toBeInTheDocument();

    const desktopRail = screen.getByRole('complementary', {
      name: /touring index/i,
    });
    const list = within(desktopRail).getByRole('list', {
      name: /ranked venues/i,
    });
    const items = within(list).getAllByRole('listitem');

    expect(items.length).toBeGreaterThanOrEqual(6);

    // Top venue is #1, next two are tied at #2, fourth is #4
    expect(within(items[0]).getByText('#1')).toBeInTheDocument();
    expect(within(items[0]).getByText('The Stag & Huntsman')).toBeInTheDocument();

    expect(within(items[1]).getByText('#2')).toBeInTheDocument();
    expect(within(items[2]).getByText('#2')).toBeInTheDocument();
    expect(within(items[3]).getByText('#4')).toBeInTheDocument();
  });
});
