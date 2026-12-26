import { GoogleAuth } from 'google-auth-library';
import type { RawSheetRow, Venue } from '@/domain/types';
import { parseVenuesFromRows } from '@/domain/venues';
import { FIXTURE_SHEET_ROWS } from './fixtures';

export const SHEETS_REVALIDATE_SECONDS = 300;
const WORKSHEET_TITLE = 'Main';

export type SheetRowFetcher = () => Promise<RawSheetRow[] | null>;

export interface VenuesResult {
  venues: Venue[];
  source: 'google-sheets' | 'fixture';
}

const KNOWN_COLUMNS: ReadonlySet<keyof RawSheetRow> = new Set([
  'name',
  'subHeading',
  'overallRating',
  'latitude',
  'longitude',
  'websiteUrl',
  'mainImageUrl',
  'writtenReview',
  'reviewDate',
  'fareScore',
  'serviceScore',
  'parkingScore',
  'ambienceScore',
]);

function normalizeHeaderKey(header: string): string {
  const words = header
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);

  if (words.length === 0) {
    return '';
  }

  return words
    .map((word, index) => {
      const lower = word.toLowerCase();
      return index === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
}

export function sheetValuesToRawRows(values: string[][]): RawSheetRow[] {
  if (values.length < 2) {
    return [];
  }

  const headers = values[0].map(normalizeHeaderKey);

  return values.slice(1).map((cells) => {
    const row: RawSheetRow = {};
    headers.forEach((key, columnIndex) => {
      if (KNOWN_COLUMNS.has(key as keyof RawSheetRow)) {
        row[key as keyof RawSheetRow] = cells[columnIndex] ?? '';
      }
    });
    return row;
  });
}

export async function fetchRawRowsFromGoogleSheets(): Promise<RawSheetRow[] | null> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_ID?.trim();
  const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS?.trim();

  if (!spreadsheetId || !rawCredentials) {
    return null;
  }

  const credentials = JSON.parse(rawCredentials) as Record<string, unknown>;
  const auth = new GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
  });

  const client = await auth.getClient();
  const { token } = await client.getAccessToken();

  if (!token) {
    throw new Error('Failed to obtain Google Sheets access token.');
  }

  const range = encodeURIComponent(WORKSHEET_TITLE);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    next: {
      revalidate: SHEETS_REVALIDATE_SECONDS,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Google Sheets API request failed with status ${response.status}.`
    );
  }

  const payload = (await response.json()) as { values?: string[][] };
  return sheetValuesToRawRows(payload.values ?? []);
}

export async function getVenues(
  fetcher: SheetRowFetcher = fetchRawRowsFromGoogleSheets
): Promise<VenuesResult> {
  const rawRows = await fetcher();

  if (rawRows === null) {
    return {
      venues: parseVenuesFromRows(FIXTURE_SHEET_ROWS),
      source: 'fixture',
    };
  }

  return {
    venues: parseVenuesFromRows(rawRows),
    source: 'google-sheets',
  };
}
