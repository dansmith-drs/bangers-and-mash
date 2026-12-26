'use client';

import type { Venue } from '@/domain/types';
import { formatScore, getPlaqueTierClasses } from './rating-tier';

export interface TouringIndexListProps {
  venues: Venue[];
  selectedVenueSlug?: string | null;
  highlightedVenueSlug?: string | null;
  onHighlightVenue?: (slug: string) => void;
  onClearHighlightVenue?: (slug: string) => void;
  onSelectVenue?: (venue: Venue, trigger: HTMLElement) => void;
}

export function TouringIndexList({
  venues,
  selectedVenueSlug = null,
  highlightedVenueSlug = null,
  onHighlightVenue,
  onClearHighlightVenue,
  onSelectVenue,
}: TouringIndexListProps) {
  return (
    <ol aria-label="Ranked venues" className="divide-y divide-atlas-border">
      {venues.map((venue) => {
        const formattedScore = formatScore(venue.review.overallRating);
        const isSelected = selectedVenueSlug === venue.slug;
        const isHighlighted = highlightedVenueSlug === venue.slug;

        return (
          <li key={venue.slug}>
            <button
              type="button"
              data-highlighted={isHighlighted ? 'true' : 'false'}
              data-selected={isSelected ? 'true' : 'false'}
              aria-current={isSelected ? 'true' : undefined}
              onClick={(event) => onSelectVenue?.(venue, event.currentTarget)}
              onMouseEnter={() => onHighlightVenue?.(venue.slug)}
              onMouseLeave={() => onClearHighlightVenue?.(venue.slug)}
              onFocus={() => onHighlightVenue?.(venue.slug)}
              onBlur={() => onClearHighlightVenue?.(venue.slug)}
              className={`flex w-full cursor-pointer items-center justify-between gap-3 border-l-4 py-3.5 pr-4 text-left transition-[scale,background-color,border-color] duration-150 ease-out focus-visible:bg-atlas-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brass-500 enabled:active:scale-[0.96] ${
                isSelected
                  ? 'border-l-enamel-800 bg-brass-50 pl-3'
                  : isHighlighted
                    ? 'border-l-brass-500 bg-brass-50/70 pl-3'
                    : 'border-l-transparent pl-3 hover:bg-atlas-paper'
              }`}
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
