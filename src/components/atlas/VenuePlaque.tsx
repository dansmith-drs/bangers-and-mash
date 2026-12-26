'use client';

import type { Venue } from '@/domain/types';
import {
  formatScore,
  getPlaqueTailClasses,
  getPlaqueTierClasses,
  getRatingTier,
} from './rating-tier';

export interface VenuePlaqueProps {
  venue: Venue;
  displayScore?: number | null;
  onSelect?: (venue: Venue) => void;
}

export function VenuePlaque({
  venue,
  displayScore = venue.review.overallRating,
  onSelect,
}: VenuePlaqueProps) {
  const tier = getRatingTier(displayScore);
  const formattedScore = formatScore(displayScore);

  return (
    <button
      type="button"
      data-tier={tier}
      onClick={() => onSelect?.(venue)}
      aria-label={`${venue.name}, rated ${formattedScore} out of 10, ranked #${venue.rank}`}
      className="group relative inline-flex cursor-pointer flex-col items-center transition-[scale] duration-150 ease-out focus-visible:outline-none enabled:active:scale-[0.96]"
    >
      <span
        className={`inline-flex items-baseline gap-1 rounded-md border-2 px-2.5 py-1 tabular-nums transition-[background-color,border-color,box-shadow] duration-150 ease-out group-focus-visible:ring-2 group-focus-visible:ring-brass-400 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-atlas-paper ${getPlaqueTierClasses(
          displayScore
        )}`}
      >
        <span className="text-sm font-bold leading-none">{formattedScore}</span>
      </span>
      <span
        aria-hidden="true"
        className={`h-0 w-0 border-x-[6px] border-t-[6px] border-x-transparent ${getPlaqueTailClasses(
          displayScore
        )}`}
      />
    </button>
  );
}
