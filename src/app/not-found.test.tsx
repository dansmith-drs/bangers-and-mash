import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import NotFound from './not-found';

describe('NotFound (404)', () => {
  it('renders a themed touring-society 404 message with a clear link back to the atlas', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/404/)).toBeInTheDocument();

    const atlasLink = screen.getByRole('link', { name: /touring atlas/i });
    expect(atlasLink).toHaveAttribute('href', '/');
  });
});
