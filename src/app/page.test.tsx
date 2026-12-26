import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomePage from './page';

describe('HomePage (/)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders the ranked list of venues from the spreadsheet data layer with tie-aware competition ranks', async () => {
    vi.stubEnv('GOOGLE_SHEETS_ID', '');
    vi.stubEnv('GOOGLE_SERVICE_ACCOUNT_CREDENTIALS', '');

    const element = await HomePage();
    render(element);

    expect(
      screen.getByRole('heading', { name: /bangers and mash/i })
    ).toBeInTheDocument();

    const list = screen.getByRole('list', { name: /ranked venues/i });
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
