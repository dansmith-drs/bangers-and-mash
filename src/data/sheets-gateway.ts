import { GoogleAuth } from 'google-auth-library';
import { unstable_cache } from 'next/cache';
import {
  RAW_SHEET_COLUMNS,
  type RawSheetColumn,
  type RawSheetRow,
  type Venue,
} from '@/domain/types';
import { parseVenuesFromRows } from '@/domain/venues';
import { FIXTURE_SHEET_ROWS } from './fixtures';

export const SHEETS_REVALIDATE_SECONDS = 300;
const WORKSHEET_TITLE = 'Main';

export type SheetRowFetcher = () => Promise<RawSheetRow[] | null>;

export interface VenuesResult {
  venues: Venue[];
  source: 'google-sheets' | 'fixture';
}

function normalizeHeaderLookupKey(header: string): string {
  return header.replace(/[^a-zA-Z0-9]+/g, '').toLowerCase();
}

const COLUMN_LOOKUP: ReadonlyMap<string, RawSheetColumn> = new Map(
  RAW_SHEET_COLUMNS.map((column) => [normalizeHeaderLookupKey(column), column])
);

export function sheetValuesToRawRows(values: string[][]): RawSheetRow[] {
  if (values.length < 2) {
    return [];
  }

  const headers = values[0].map((header) =>
    COLUMN_LOOKUP.get(normalizeHeaderLookupKey(header))
  );

  return values.slice(1).map((cells) => {
    const row: RawSheetRow = {};
    headers.forEach((column, columnIndex) => {
      if (column) {
        row[column] = cells[columnIndex] ?? '';
      }
    });
    return row;
  });
}

async function fetchSheetValuesUncached(
  spreadsheetId: string,
  rawCredentials: string
): Promise<RawSheetRow[]> {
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
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(
      `Google Sheets API request failed with status ${response.status}.`
    );
  }

  const payload = (await response.json()) as { values?: string[][] };
  return sheetValuesToRawRows(payload.values ?? []);
}

const fetchSheetValuesCached = unstable_cache(
  async (spreadsheetId: string, rawCredentials: string) =>
    fetchSheetValuesUncached(spreadsheetId, rawCredentials),
  ['google-sheets-main-rows'],
  { revalidate: SHEETS_REVALIDATE_SECONDS }
);

export async function fetchRawRowsFromGoogleSheets(): Promise<RawSheetRow[] | null> {
  const spreadsheetId = process.env.GOOGLE_SHEETS_ID?.trim();
  const rawCredentials = process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS?.trim();

  if (!spreadsheetId || !rawCredentials) {
    return null;
  }

  return fetchSheetValuesCached(spreadsheetId, rawCredentials);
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
