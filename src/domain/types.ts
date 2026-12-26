export interface RawSheetRow {
  name?: string | number | null;
  subHeading?: string | number | null;
  overallRating?: string | number | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  websiteUrl?: string | number | null;
  mainImageUrl?: string | number | null;
  writtenReview?: string | number | null;
  reviewDate?: string | number | null;
  fareScore?: string | number | null;
  serviceScore?: string | number | null;
  parkingScore?: string | number | null;
  ambienceScore?: string | number | null;
}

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
