export const RAW_SHEET_COLUMNS = [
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
] as const;

export type RawSheetColumn = (typeof RAW_SHEET_COLUMNS)[number];

export type RawSheetRow = Partial<
  Record<RawSheetColumn, string | number | null>
>;

export type CriteriaKey = 'fare' | 'service' | 'parking' | 'ambience';

export interface CriteriaScores {
  fare: number | null;
  service: number | null;
  parking: number | null;
  ambience: number | null;
}

export interface Review {
  overallRating: number;
  criteriaScores: CriteriaScores;
  writtenReview: string;
  reviewParagraphs: string[];
  reviewDate: string | null;
}

export interface Venue {
  slug: string;
  name: string;
  subHeading: string;
  rank: number;
  latitude: number | null;
  longitude: number | null;
  websiteUrl: string | null;
  mainImageUrl: string | null;
  review: Review;
}
