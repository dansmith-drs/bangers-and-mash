'use client';

import type { Venue } from '@/domain/types';
import { getActivePlaqueLens, type VenueLens } from '@/domain/venue-query';
import {
  formatScore,
  getPlaqueTailClasses,
  getPlaqueTierClasses,
  getRatingTier,
} from './rating-tier';

export interface VenuePlaqueProps {
  venue: Venue;
  displayScore?: number | null;
  lens?: VenueLens;
  isHighlighted?: boolean;
  isSelected?: boolean;
  onHighlight?: (slug: string) => void;
  onClearHighlight?: (slug: string) => void;
  onSelect?: (venue: Venue, trigger: HTMLElement) => void;
}

const DEFAULT_LENS = getActivePlaqueLens('overall-desc');

export function VenuePlaque({
  venue,
  displayScore = venue.review.overallRating,
  lens = DEFAULT_LENS,
  isHighlighted = false,
  isSelected = false,
  onHighlight,
  onClearHighlight,
  onSelect,
}: VenuePlaqueProps) {
  const tier = getRatingTier(displayScore);
  const formattedScore = formatScore(displayScore);
  const isActive = isHighlighted || isSelected;

  const ariaLabel = lens.isCriterion
    ? displayScore !== null
      ? `${venue.name}, ${lens.label} score ${formattedScore} out of 10, ranked #${venue.rank}`
      : `${venue.name}, ${lens.label} score not recorded, ranked #${venue.rank}`
    : `${venue.name}, rated ${formattedScore} out of 10, ranked #${venue.rank}`;

  return (
    <button
      type="button"
      data-tier={tier}
      data-metric={lens.key}
      data-highlighted={isHighlighted ? 'true' : 'false'}
      data-selected={isSelected ? 'true' : 'false'}
      aria-pressed={isSelected}
      onClick={(event) => onSelect?.(venue, event.currentTarget)}
      onMouseEnter={() => onHighlight?.(venue.slug)}
      onMouseLeave={() => onClearHighlight?.(venue.slug)}
      onFocus={() => onHighlight?.(venue.slug)}
      onBlur={() => onClearHighlight?.(venue.slug)}
      aria-label={ariaLabel}
      className={`group relative inline-flex cursor-pointer flex-col items-center transition-[scale] duration-150 ease-out focus-visible:outline-none enabled:active:scale-[0.96] ${
        isActive ? 'motion-safe:scale-110' : ''
      }`}
    >
      {isActive ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-brass-500/80 bg-enamel-950 px-2 py-0.5 text-[11px] font-semibold text-atlas-surface shadow-md"
        >
          {venue.name}
        </span>
      ) : null}
      <span
        className={`inline-flex items-baseline gap-1 rounded-md border-2 px-2.5 py-1 tabular-nums transition-[background-color,border-color,box-shadow] duration-150 ease-out group-focus-visible:ring-2 group-focus-visible:ring-brass-400 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-atlas-paper ${getPlaqueTierClasses(
          displayScore
        )} ${
          isSelected
            ? 'ring-2 ring-umber-900 ring-offset-2 ring-offset-brass-200 shadow-lg'
            : isHighlighted
              ? 'ring-2 ring-brass-400 ring-offset-2 ring-offset-atlas-paper shadow-lg'
              : ''
        }`}
      >
        {lens.isCriterion ? (
          <span
            aria-hidden="true"
            className="text-[10px] font-semibold leading-none opacity-80"
          >
            {lens.shortLabel}
          </span>
        ) : null}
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
