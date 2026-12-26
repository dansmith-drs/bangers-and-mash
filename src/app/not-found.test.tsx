import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import NotFound from './not-found';

describe('NotFound (404)', () => {
  it('renders a themed touring-society 404 message with navigation, footer, and a clear link back to the atlas', () => {
    render(<NotFound />);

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

    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(within(main).getByText(/404/)).toBeInTheDocument();

    const atlasLink = within(main).getByRole('link', {
      name: /touring atlas/i,
    });
    expect(atlasLink).toHaveAttribute('href', '/');

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByText(/Dan Smith/i)).toBeInTheDocument();
    expect(
      within(footer).getByRole('link', { name: /github/i })
    ).toHaveAttribute('href', 'https://github.com/dansmith-drs/bangers-and-mash');
  });
});
