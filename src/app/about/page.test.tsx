import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AboutPage, { metadata } from './page';

describe('AboutPage (/about — Society Charter)', () => {
  it('exports Society Charter page metadata', () => {
    expect(metadata.title).toBe('Society Charter — Bangers and Mash');
    expect(metadata.description).toMatch(/Kevin and Roger/i);
    expect(metadata.description).toMatch(/Buckinghamshire/i);
  });

  it('presents Kevin and Roger, the touring remit, and all four Criteria Scores', () => {
    render(<AboutPage />);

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

  it('renders primary navigation landmarks and footer with Dan Smith credit and repository link', () => {
    render(<AboutPage />);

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
});
