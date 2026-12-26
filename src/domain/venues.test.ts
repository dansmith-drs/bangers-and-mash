import { describe, expect, it } from 'vitest';
import type { RawSheetRow } from './types';
import { parseVenuesFromRows } from './venues';

describe('parseVenuesFromRows', () => {
  it('parses a venue row and handles missing or blank criteria scores without throwing', () => {
    const rows: RawSheetRow[] = [
      {
        name: 'The Stag & Huntsman',
        subHeading: 'Hambleden, Buckinghamshire',
        overallRating: '8.5',
        latitude: '51.5724',
        longitude: '-0.8669',
        websiteUrl: 'https://stagandhuntsman.example.co.uk',
        mainImageUrl: '',
        writtenReview: 'A fine plate of sausages and mash.',
        reviewDate: '2024-10-12',
        fareScore: '9',
        serviceScore: '',
        parkingScore: null,
        ambienceScore: 'N/A',
      },
    ];

    const venues = parseVenuesFromRows(rows);

    expect(venues).toHaveLength(1);
    expect(venues[0]).toEqual({
      slug: 'the-stag-and-huntsman',
      name: 'The Stag & Huntsman',
      subHeading: 'Hambleden, Buckinghamshire',
      rank: 1,
      latitude: 51.5724,
      longitude: -0.8669,
      websiteUrl: 'https://stagandhuntsman.example.co.uk',
      mainImageUrl: null,
      review: {
        overallRating: 8.5,
        criteriaScores: {
          fare: 9,
          service: null,
          parking: null,
          ambience: null,
        },
        writtenReview: 'A fine plate of sausages and mash.',
        reviewParagraphs: ['A fine plate of sausages and mash.'],
        reviewDate: '2024-10-12',
      },
    });
  });

  it('computes standard competition rank for ties (#1, #2, #2, #4) ordered by overall rating', () => {
    const rows: RawSheetRow[] = [
      { name: 'The Red Lion', overallRating: '7.5' },
      { name: 'The Plough', overallRating: '8.5' },
      { name: 'The Crown', overallRating: '9.2' },
      { name: 'The Bell', overallRating: '8.5' },
    ];

    const venues = parseVenuesFromRows(rows);

    expect(
      venues.map((v) => ({
        name: v.name,
        rating: v.review.overallRating,
        rank: v.rank,
      }))
    ).toEqual([
      { name: 'The Crown', rating: 9.2, rank: 1 },
      { name: 'The Bell', rating: 8.5, rank: 2 },
      { name: 'The Plough', rating: 8.5, rank: 2 },
      { name: 'The Red Lion', rating: 7.5, rank: 4 },
    ]);
  });

  it('normalizes both literal \\n and actual newlines into review paragraphs', () => {
    const rows: RawSheetRow[] = [
      {
        name: 'The George & Dragon',
        overallRating: '8',
        writtenReview:
          'First paragraph with literal break.\\n\\nSecond paragraph.\r\nThird paragraph.\n\n  Fourth paragraph.  ',
      },
    ];

    const [venue] = parseVenuesFromRows(rows);

    expect(venue.review.reviewParagraphs).toEqual([
      'First paragraph with literal break.',
      'Second paragraph.',
      'Third paragraph.',
      'Fourth paragraph.',
    ]);
  });

  it('generates deterministic unique human-readable slugs independent of overall rating', () => {
    const rows: RawSheetRow[] = [
      {
        name: 'The Red Lion',
        subHeading: 'Great Missenden',
        overallRating: '9.0',
      },
      {
        name: 'The Red Lion',
        subHeading: 'Chenies',
        overallRating: '7.5',
      },
      {
        name: "The King's Arms",
        subHeading: 'Amersham',
        overallRating: '7.0',
      },
    ];

    const venues = parseVenuesFromRows(rows);

    expect(
      venues.map((v) => ({
        name: v.name,
        subHeading: v.subHeading,
        slug: v.slug,
      }))
    ).toEqual([
      {
        name: 'The Red Lion',
        subHeading: 'Great Missenden',
        slug: 'the-red-lion-2',
      },
      { name: 'The Red Lion', subHeading: 'Chenies', slug: 'the-red-lion' },
      { name: "The King's Arms", subHeading: 'Amersham', slug: 'the-kings-arms' },
    ]);
  });
});
