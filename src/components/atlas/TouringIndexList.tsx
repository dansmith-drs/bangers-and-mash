'use client';

import type { Venue } from '@/domain/types';
import {
  getActiveVenueLens,
  getVenueScoreForLens,
  type VenueSortMode,
} from '@/domain/venue-query';
import {
  formatLensScorePhrase,
  formatScore,
  getPlaqueTierClasses,
} from './rating-tier';

export interface TouringIndexListProps {
  venues: Venue[];
  sortMode?: VenueSortMode;
  searchQuery?: string;
  selectedVenueSlug?: string | null;
  highlightedVenueSlug?: string | null;
  onHighlightVenue?: (slug: string) => void;
  onClearHighlightVenue?: (slug: string) => void;
  onSelectVenue?: (venue: Venue, trigger: HTMLElement) => void;
  onResetSearch?: () => void;
}

export function TouringIndexList({
  venues,
  sortMode = 'overall-desc',
  searchQuery = '',
  selectedVenueSlug = null,
  highlightedVenueSlug = null,
  onHighlightVenue,
  onClearHighlightVenue,
  onSelectVenue,
  onResetSearch,
}: TouringIndexListProps) {
  const activeLens = getActiveVenueLens(sortMode);
  const trimmedQuery = searchQuery.trim();

  if (venues.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
        <p className="font-display text-base font-semibold text-umber-900">
          {trimmedQuery.length > 0
            ? `No Venues match “${trimmedQuery}”`
            : 'No Venues recorded yet'}
        </p>
        <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-umber-600">
          {trimmedQuery.length > 0
            ? 'Kevin and Roger have yet to inspect a Venue or town matching that search. Reset your search to return to the full county register.'
            : 'The county register is presently empty.'}
        </p>
        {trimmedQuery.length > 0 && onResetSearch ? (
          <button
            type="button"
            onClick={onResetSearch}
            className="mt-4 cursor-pointer rounded-md border border-brass-600 bg-enamel-800 px-3.5 py-1.5 text-xs font-semibold text-atlas-surface shadow-xs transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 enabled:active:scale-[0.96]"
          >
            Reset search
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <ol aria-label="Ranked venues" className="divide-y divide-atlas-border">
      {venues.map((venue) => {
        const displayScore = getVenueScoreForLens(venue, activeLens);
        const formattedScore = formatScore(displayScore);
        const isSelected = selectedVenueSlug === venue.slug;
        const isHighlighted = highlightedVenueSlug === venue.slug;
        const scoreAriaLabel = formatLensScorePhrase(
          activeLens,
          displayScore,
          'Overall rating'
        );

        return (
          <li key={venue.slug}>
            <button
              type="button"
              data-venue-name={venue.name}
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
                  <span
                    className="shrink-0 tabular-nums text-xs font-semibold text-enamel-700"
                    title={
                      activeLens.isCriterion
                        ? `Overall rank #${venue.rank}`
                        : undefined
                    }
                    aria-label={`Overall rank #${venue.rank}`}
                  >
                    {activeLens.isCriterion ? (
                      <>
                        <span className="text-[10px] font-medium text-umber-600">
                          Overall{' '}
                        </span>
                        #{venue.rank}
                      </>
                    ) : (
                      `#${venue.rank}`
                    )}
                  </span>
                  <span className="truncate font-display text-base font-semibold text-umber-900">
                    {venue.name}
                  </span>
                </div>
                {venue.subHeading ? (
                  <p
                    className={`mt-0.5 truncate text-xs text-umber-600 ${
                      activeLens.isCriterion ? '' : 'pl-6'
                    }`}
                  >
                    {venue.subHeading}
                  </p>
                ) : null}
              </div>

              <span
                data-metric={activeLens.key}
                className={`inline-flex shrink-0 items-baseline gap-1 rounded border px-2 py-0.5 tabular-nums text-xs font-bold ${getPlaqueTierClasses(
                  displayScore
                )}`}
                aria-label={scoreAriaLabel}
              >
                {activeLens.isCriterion ? (
                  <span aria-hidden="true" className="text-[10px] font-semibold opacity-80">
                    {activeLens.shortLabel}
                  </span>
                ) : null}
                <span>{formattedScore}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
