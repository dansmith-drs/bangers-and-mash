import { describe, expect, it } from 'vitest';
import { FIXTURE_SHEET_ROWS } from '@/data/fixtures';
import type { RawSheetRow } from './types';
import {
  filterAndSortVenues,
  getActivePlaqueLens,
  getVenueLensScore,
} from './venue-query';
import { parseVenuesFromRows } from './venues';

describe('filterAndSortVenues', () => {
  const fixtureVenues = parseVenuesFromRows(FIXTURE_SHEET_ROWS);

  it('filters venues case-insensitively by venue name and trims whitespace', () => {
    const result = filterAndSortVenues(fixtureVenues, {
      query: '  CROWN  ',
      sortMode: 'overall-desc',
    });

    expect(result.map((v) => v.name)).toEqual(['The Crown']);
  });

  it('returns an empty list when no venue names match the query', () => {
    const result = filterAndSortVenues(fixtureVenues, {
      query: 'The Nonexistent Tavern',
      sortMode: 'overall-desc',
    });

    expect(result).toEqual([]);
  });

  it('sorts by overall rating best first and worst first with deterministic A-Z tie-breaking', () => {
    const bestFirst = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'overall-desc',
    });
    expect(bestFirst.map((v) => v.name)).toEqual([
      'The Stag & Huntsman',
      'The Crown',
      'The Royal Standard of England',
      'The Polecat Inn',
      'The King’s Arms',
      'The Shoulder of Mutton',
      'The Two Brewers',
    ]);

    const worstFirst = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'overall-asc',
    });
    expect(worstFirst.map((v) => v.name)).toEqual([
      'The Two Brewers',
      'The Shoulder of Mutton',
      'The King’s Arms',
      'The Polecat Inn',
      'The Crown',
      'The Royal Standard of England',
      'The Stag & Huntsman',
    ]);
  });

  it('sorts by each individual criteria score with null scores last and deterministic ties', () => {
    const bestFare = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'fare-desc',
    });
    expect(bestFare.slice(0, 3).map((v) => v.name)).toEqual([
      'The Stag & Huntsman',
      'The Crown',
      'The Royal Standard of England',
    ]);

    const bestAmbience = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'ambience-desc',
    });
    expect(bestAmbience.slice(0, 3).map((v) => v.name)).toEqual([
      'The Royal Standard of England',
      'The Stag & Huntsman',
      'The Crown',
    ]);

    const bestService = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'service-desc',
    });
    // 9.0, then three-way 8.5 tie broken by overallRating desc then name A-Z
    expect(bestService.slice(0, 4).map((v) => v.name)).toEqual([
      'The Stag & Huntsman',
      'The Crown',
      'The Royal Standard of England',
      'The Polecat Inn',
    ]);

    const bestParking = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'parking-desc',
    });
    // Polecat (9.0), Stag (8.5, overall 9.2), Crown (8.5, overall 8.7), ..., King's Arms (null) last
    expect(bestParking.map((v) => v.name)).toEqual([
      'The Polecat Inn',
      'The Stag & Huntsman',
      'The Crown',
      'The Royal Standard of England',
      'The Shoulder of Mutton',
      'The Two Brewers',
      'The King’s Arms',
    ]);
  });

  it('sorts alphabetically A-Z and Z-A', () => {
    const aToZ = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'name-asc',
    });
    expect(aToZ.map((v) => v.name)).toEqual([
      'The Crown',
      'The King’s Arms',
      'The Polecat Inn',
      'The Royal Standard of England',
      'The Shoulder of Mutton',
      'The Stag & Huntsman',
      'The Two Brewers',
    ]);

    const zToA = filterAndSortVenues(fixtureVenues, {
      query: '',
      sortMode: 'name-desc',
    });
    expect(zToA.map((v) => v.name)).toEqual([
      'The Two Brewers',
      'The Stag & Huntsman',
      'The Shoulder of Mutton',
      'The Royal Standard of England',
      'The Polecat Inn',
      'The King’s Arms',
      'The Crown',
    ]);
  });

  it('sorts by most recent visit date handling ISO, UK slash dates, invalid dates, and missing dates', () => {
    const rows: RawSheetRow[] = [
      { name: 'Older ISO', overallRating: '9.0', reviewDate: '2024-03-10' },
      { name: 'UK Slash Newer', overallRating: '7.0', reviewDate: '15/06/2025' },
      { name: 'Invalid Date', overallRating: '9.5', reviewDate: '2025-02-31' },
      { name: 'Missing Date', overallRating: '8.0', reviewDate: '' },
      { name: 'Tied Date Higher', overallRating: '8.8', reviewDate: '2025-01-20' },
      { name: 'Tied Date Lower', overallRating: '7.2', reviewDate: '2025-01-20' },
    ];
    const venues = parseVenuesFromRows(rows);

    const recent = filterAndSortVenues(venues, {
      query: '',
      sortMode: 'recent',
    });

    expect(recent.map((v) => v.name)).toEqual([
      'UK Slash Newer',
      'Tied Date Higher',
      'Tied Date Lower',
      'Older ISO',
      'Invalid Date',
      'Missing Date',
    ]);
  });
});

describe('getActivePlaqueLens and getVenueLensScore', () => {
  const [stag] = parseVenuesFromRows(FIXTURE_SHEET_ROWS);

  it('returns the corresponding criteria lens and score when sorted by a criterion', () => {
    expect(getActivePlaqueLens('parking-desc')).toEqual({
      key: 'parking',
      label: 'Parking',
      shortLabel: 'Prk',
      isCriterion: true,
    });
    expect(getVenueLensScore(stag, 'parking-desc')).toBe(8.5);

    expect(getActivePlaqueLens('fare-desc').key).toBe('fare');
    expect(getVenueLensScore(stag, 'fare-desc')).toBe(9.5);

    expect(getActivePlaqueLens('ambience-desc').key).toBe('ambience');
    expect(getVenueLensScore(stag, 'ambience-desc')).toBe(9.5);

    expect(getActivePlaqueLens('service-desc').key).toBe('service');
    expect(getVenueLensScore(stag, 'service-desc')).toBe(9.0);
  });

  it('reverts to Overall Rating lens for non-criterion sort modes', () => {
    for (const sortMode of [
      'overall-desc',
      'overall-asc',
      'name-asc',
      'name-desc',
      'recent',
    ] as const) {
      expect(getActivePlaqueLens(sortMode)).toEqual({
        key: 'overall',
        label: 'Overall Rating',
        shortLabel: 'Ovr',
        isCriterion: false,
      });
      expect(getVenueLensScore(stag, sortMode)).toBe(9.2);
    }
  });
});
