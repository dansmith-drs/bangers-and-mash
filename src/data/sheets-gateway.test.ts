import { afterEach, describe, expect, it } from 'vitest';
import type { RawSheetRow } from '@/domain/types';
import { getVenues, sheetValuesToRawRows } from './sheets-gateway';

describe('Google Sheets gateway seam', () => {
  const originalSheetId = process.env.GOOGLE_SHEETS_ID;
  const originalCreds = process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS;

  afterEach(() => {
    if (originalSheetId === undefined) {
      delete process.env.GOOGLE_SHEETS_ID;
    } else {
      process.env.GOOGLE_SHEETS_ID = originalSheetId;
    }

    if (originalCreds === undefined) {
      delete process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS;
    } else {
      process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS = originalCreds;
    }
  });

  it('falls back cleanly to Buckinghamshire fixture data when Google Sheets credentials are unset', async () => {
    delete process.env.GOOGLE_SHEETS_ID;
    delete process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS;

    const result = await getVenues();

    expect(result.source).toBe('fixture');
    expect(result.venues.length).toBeGreaterThanOrEqual(6);
    expect(result.venues[0].rank).toBe(1);
    expect(result.venues.some((v) => v.rank === 2)).toBe(true);
    expect(
      result.venues.every(
        (v) =>
          v.slug.length > 0 &&
          v.latitude !== null &&
          v.longitude !== null &&
          v.latitude > 51 &&
          v.latitude < 52.5
      )
    ).toBe(true);
  });

  it('parses and ranks rows returned through the injected spreadsheet fetcher seam', async () => {
    const stubRows: RawSheetRow[] = [
      {
        name: 'The Royal Standard of England',
        subHeading: 'Forty Green, Beaconsfield',
        overallRating: '8.8',
        fareScore: '9',
        serviceScore: '8.5',
        parkingScore: '8',
        ambienceScore: '9.5',
        writtenReview: 'Historic beams and rich onion gravy.\\nWorth the drive.',
        reviewDate: '2024-11-03',
      },
      {
        name: 'The Crown',
        subHeading: 'Penn, Buckinghamshire',
        overallRating: '8.8',
        fareScore: '9',
        serviceScore: '',
        parkingScore: '8',
        ambienceScore: '9',
        writtenReview: 'Comforting mash.',
        reviewDate: '2024-09-14',
      },
      {
        name: 'The Bell',
        subHeading: 'Aston Clinton',
        overallRating: '7.4',
        fareScore: '7',
        serviceScore: '8',
        parkingScore: '7.5',
        ambienceScore: '7',
        writtenReview: 'Solid village fare.',
        reviewDate: '2024-06-21',
      },
    ];

    const result = await getVenues(async () => stubRows);

    expect(result.source).toBe('google-sheets');
    expect(result.venues.map((v) => ({ name: v.name, rank: v.rank }))).toEqual([
      { name: 'The Crown', rank: 1 },
      { name: 'The Royal Standard of England', rank: 1 },
      { name: 'The Bell', rank: 3 },
    ]);
    expect(result.venues[0].review.criteriaScores.service).toBeNull();
    expect(result.venues[1].review.reviewParagraphs).toEqual([
      'Historic beams and rich onion gravy.',
      'Worth the drive.',
    ]);
  });

  it('maps both camelCase and title-cased Google Sheets header rows into RawSheetRow records', () => {
    const values = [
      [
        'Name',
        'Sub Heading',
        'Overall Rating',
        'Latitude',
        'Longitude',
        'Website URL',
        'Main Image URL',
        'Written Review',
        'Review Date',
        'Fare Score',
        'Service Score',
        'Parking Score',
        'Ambience Score',
      ],
      [
        'The Polecat Inn',
        'Prestwood',
        '8.4',
        '51.6948',
        '-0.7331',
        'https://polecat.example.co.uk',
        '',
        'Generous gravy.',
        '2025-01-19',
        '8.5',
        '8',
        '9',
        '8',
      ],
    ];

    const rows = sheetValuesToRawRows(values);

    expect(rows).toEqual([
      {
        name: 'The Polecat Inn',
        subHeading: 'Prestwood',
        overallRating: '8.4',
        latitude: '51.6948',
        longitude: '-0.7331',
        websiteUrl: 'https://polecat.example.co.uk',
        mainImageUrl: '',
        writtenReview: 'Generous gravy.',
        reviewDate: '2025-01-19',
        fareScore: '8.5',
        serviceScore: '8',
        parkingScore: '9',
        ambienceScore: '8',
      },
    ]);
  });
});
