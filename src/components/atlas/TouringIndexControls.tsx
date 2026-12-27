'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { RefObject } from 'react';
import {
  VENUE_SORT_OPTIONS,
  type VenueSortMode,
} from '@/domain/venue-query';

export interface TouringIndexControlsProps {
  surfaceId: 'desktop' | 'mobile';
  searchQuery: string;
  sortMode: VenueSortMode;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  onSearchChange: (query: string) => void;
  onSortChange: (mode: VenueSortMode) => void;
  onClearSearch?: () => void;
}

const SORT_INDICATOR_SPRING = {
  type: 'spring' as const,
  duration: 0.4,
  bounce: 0,
};

const GENERAL_SORT_OPTIONS = VENUE_SORT_OPTIONS.filter(
  (option) => option.group === 'general'
);
const CRITERIA_SORT_OPTIONS = VENUE_SORT_OPTIONS.filter(
  (option) => option.group === 'criteria'
);

export function TouringIndexControls({
  surfaceId,
  searchQuery,
  sortMode,
  searchInputRef,
  onSearchChange,
  onSortChange,
  onClearSearch,
}: TouringIndexControlsProps) {
  const prefersReducedMotion = useReducedMotion();
  const indicatorLayoutId = `${surfaceId}-sort-indicator`;
  const searchInputId = `${surfaceId}-venue-search`;

  const renderSortButton = (
    option: (typeof VENUE_SORT_OPTIONS)[number],
    compact = false
  ) => {
    const isActive = sortMode === option.mode;

    return (
      <button
        key={option.mode}
        type="button"
        aria-pressed={isActive}
        aria-label={option.ariaLabel}
        onClick={() => onSortChange(option.mode)}
        className={`relative cursor-pointer rounded-md py-1 text-xs font-medium transition-[scale,color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 enabled:active:scale-[0.96] ${
          compact ? 'px-2' : 'px-2.5'
        } ${
          isActive
            ? 'text-atlas-surface'
            : 'text-umber-700 hover:bg-atlas-surface/70 hover:text-umber-900'
        }`}
      >
        {isActive ? (
          <motion.span
            layoutId={indicatorLayoutId}
            transition={
              prefersReducedMotion ? { duration: 0 } : SORT_INDICATOR_SPRING
            }
            aria-hidden="true"
            className="absolute inset-0 rounded-md border border-enamel-950 bg-enamel-800 shadow-xs"
          />
        ) : null}
        <span className="relative z-10 whitespace-nowrap">{option.label}</span>
      </button>
    );
  };

  return (
    <div className="shrink-0 space-y-2.5 border-b border-atlas-border bg-atlas-paper/90 px-3.5 py-3">
      {/* Live case-insensitive venue search */}
      <div className="relative">
        <label htmlFor={searchInputId} className="sr-only">
          Search Venues by name or town
        </label>
        <input
          ref={searchInputRef}
          id={searchInputId}
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search Venues by name or town…"
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-md border border-atlas-border bg-atlas-surface py-1.5 pl-3 pr-14 text-sm text-umber-900 placeholder:text-umber-500 focus-visible:border-enamel-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500/70"
        />
        {searchQuery.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              if (onClearSearch) {
                onClearSearch();
              } else {
                onSearchChange('');
                searchInputRef?.current?.focus();
              }
            }}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer rounded px-2 py-0.5 text-xs font-semibold text-enamel-800 transition-[scale,background-color] duration-150 ease-out hover:bg-atlas-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 enabled:active:scale-[0.96]"
          >
            Clear
          </button>
        ) : null}
      </div>

      {/* Sort & criteria lens controls */}
      <div role="group" aria-label="Sort Venues" className="space-y-2">
        <div className="flex flex-wrap gap-1">
          {GENERAL_SORT_OPTIONS.map((option) => renderSortButton(option))}
        </div>

        <div className="flex flex-nowrap items-center gap-1 overflow-x-auto border-t border-atlas-border/80 pt-2">
          <span className="mr-0.5 shrink-0 whitespace-nowrap text-[11px] font-semibold text-umber-600">
            Criteria lens:
          </span>
          {CRITERIA_SORT_OPTIONS.map((option) =>
            renderSortButton(option, true)
          )}
        </div>
      </div>
    </div>
  );
}
