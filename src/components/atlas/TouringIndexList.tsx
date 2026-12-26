'use client';

import type { Venue } from '@/domain/types';
import { formatScore, getPlaqueTierClasses } from './rating-tier';

export interface TouringIndexListProps {
  venues: Venue[];
  onSelectVenue?: (venue: Venue) => void;
}

export function TouringIndexList({
  venues,
  onSelectVenue,
}: TouringIndexListProps) {
  return (
    <ol aria-label="Ranked venues" className="divide-y divide-atlas-border">
      {venues.map((venue) => {
        const formattedScore = formatScore(venue.review.overallRating);

        return (
          <li key={venue.slug}>
            <button
              type="button"
              onClick={() => onSelectVenue?.(venue)}
              className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-[transform,background-color] duration-150 ease-out hover:bg-atlas-paper focus-visible:bg-atlas-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brass-500 enabled:active:scale-[0.96]"
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="shrink-0 tabular-nums text-xs font-semibold text-enamel-700">
                    #{venue.rank}
                  </span>
                  <span className="truncate font-display text-base font-semibold text-umber-900">
                    {venue.name}
                  </span>
                </div>
                {venue.subHeading ? (
                  <p className="mt-0.5 truncate pl-6 text-xs text-umber-600">
                    {venue.subHeading}
                  </p>
                ) : null}
              </div>

              <span
                className={`shrink-0 rounded border px-2 py-0.5 tabular-nums text-xs font-bold ${getPlaqueTierClasses(
                  venue.review.overallRating
                )}`}
                aria-label={`Overall rating ${formattedScore} out of 10`}
              >
                {formattedScore}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
