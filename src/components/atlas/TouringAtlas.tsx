'use client';

import {
  AnimatePresence,
  motion,
  type PanInfo,
  useDragControls,
  useReducedMotion,
} from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SiteFooter } from '@/components/SiteFooter';
import type { VenuesResult } from '@/data/sheets-gateway';
import type { Venue } from '@/domain/types';
import {
  computeCriteriaAverages,
  filterAndSortVenues,
  isVenueSortMode,
  type VenueSortMode,
} from '@/domain/venue-query';
import { AtlasMapCanvas } from './AtlasMapCanvas';
import { InspectionSheet } from './InspectionSheet';
import { SocietyMasthead } from './SocietyMasthead';
import { TouringIndexControls } from './TouringIndexControls';
import { TouringIndexList } from './TouringIndexList';

export interface TouringAtlasProps {
  venues: Venue[];
  source: VenuesResult['source'];
}

interface TouringIndexBodyProps {
  surfaceId: 'desktop' | 'mobile';
  venues: Venue[];
  searchQuery: string;
  sortMode: VenueSortMode;
  selectedVenueSlug: string | null;
  highlightedVenueSlug: string | null;
  onSearchChange: (query: string) => void;
  onSortChange: (mode: VenueSortMode) => void;
  onHighlightVenue: (slug: string) => void;
  onClearHighlightVenue: (slug: string) => void;
  onSelectVenue: (venue: Venue, trigger: HTMLElement) => void;
}

function TouringIndexBody({
  surfaceId,
  venues,
  searchQuery,
  sortMode,
  selectedVenueSlug,
  highlightedVenueSlug,
  onSearchChange,
  onSortChange,
  onHighlightVenue,
  onClearHighlightVenue,
  onSelectVenue,
}: TouringIndexBodyProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const handleResetSearchAndFocus = useCallback(() => {
    onSearchChange('');
    searchInputRef.current?.focus();
  }, [onSearchChange]);

  return (
    <>
      <TouringIndexControls
        surfaceId={surfaceId}
        searchQuery={searchQuery}
        sortMode={sortMode}
        searchInputRef={searchInputRef}
        onSearchChange={onSearchChange}
        onSortChange={onSortChange}
        onClearSearch={handleResetSearchAndFocus}
      />

      <div className="flex-1 overflow-y-auto">
        <TouringIndexList
          venues={venues}
          sortMode={sortMode}
          searchQuery={searchQuery}
          selectedVenueSlug={selectedVenueSlug}
          highlightedVenueSlug={highlightedVenueSlug}
          onHighlightVenue={onHighlightVenue}
          onClearHighlightVenue={onClearHighlightVenue}
          onSelectVenue={onSelectVenue}
          onResetSearch={handleResetSearchAndFocus}
        />
      </div>
    </>
  );
}

const SHEET_SPRING = {
  type: 'spring' as const,
  duration: 0.45,
  bounce: 0,
};

/** Desktop rail width (384px) + left inset (16px) + clearance (16px). */
const DESKTOP_RAIL_HIDDEN_X = -416;
const DRAG_COMMIT_THRESHOLD_PX = 64;
const MOBILE_SHEET_DRAG_TRAVEL_PX = 360;

interface AtlasUrlState {
  venue: string | null;
  sort: VenueSortMode;
  q: string;
}

function parseAtlasSearchParams(
  search: string,
  venues: readonly Venue[]
): AtlasUrlState {
  const params = new URLSearchParams(search);
  const rawVenue = params.get('venue');
  const rawSort = params.get('sort');
  const rawQuery = params.get('q') ?? '';

  const venue =
    rawVenue && venues.some((candidate) => candidate.slug === rawVenue)
      ? rawVenue
      : null;
  const sort: VenueSortMode =
    rawSort && isVenueSortMode(rawSort) ? rawSort : 'overall-desc';

  return {
    venue,
    sort,
    q: rawQuery,
  };
}

function syncAtlasUrlHistory(
  nextState: AtlasUrlState,
  mode: 'push' | 'replace'
): void {
  if (typeof window === 'undefined') {
    return;
  }

  const url = new URL(window.location.href);

  if (nextState.venue) {
    url.searchParams.set('venue', nextState.venue);
  } else {
    url.searchParams.delete('venue');
  }

  if (nextState.sort !== 'overall-desc') {
    url.searchParams.set('sort', nextState.sort);
  } else {
    url.searchParams.delete('sort');
  }

  if (nextState.q.trim().length > 0) {
    url.searchParams.set('q', nextState.q);
  } else {
    url.searchParams.delete('q');
  }

  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

  if (nextUrl === currentUrl) {
    return;
  }

  if (mode === 'push') {
    window.history.pushState(null, '', nextUrl);
  } else {
    window.history.replaceState(null, '', nextUrl);
  }
}

export function TouringAtlas({ venues, source }: TouringAtlasProps) {
  const [isDesktopRailOpen, setIsDesktopRailOpen] = useState(true);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<VenueSortMode>('overall-desc');
  const [selectedVenueSlug, setSelectedVenueSlug] = useState<string | null>(
    null
  );
  const [highlightedVenueSlug, setHighlightedVenueSlug] = useState<
    string | null
  >(null);
  const urlStateRef = useRef<AtlasUrlState>({
    venue: null,
    sort: 'overall-desc',
    q: '',
  });
  const prefersReducedMotion = useReducedMotion();
  const mobileSheetDragControls = useDragControls();
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const desktopRailToggleRef = useRef<HTMLButtonElement | null>(null);
  const mobileSheetToggleRef = useRef<HTMLButtonElement | null>(null);

  // Hydrate initial URL query params on mount and stay in sync with browser Back/Forward
  useEffect(() => {
    const applyFromLocation = () => {
      const parsed = parseAtlasSearchParams(window.location.search, venues);
      urlStateRef.current = parsed;
      setSelectedVenueSlug(parsed.venue);
      setSortMode(parsed.sort);
      setSearchQuery(parsed.q);
    };

    applyFromLocation();
    window.addEventListener('popstate', applyFromLocation);
    return () => {
      window.removeEventListener('popstate', applyFromLocation);
    };
  }, [venues]);

  const visibleVenues = useMemo(
    () => filterAndSortVenues(venues, { query: searchQuery, sortMode }),
    [venues, searchQuery, sortMode]
  );

  const countyAverages = useMemo(
    () => computeCriteriaAverages(venues),
    [venues]
  );

  const selectedVenue =
    selectedVenueSlug !== null
      ? (venues.find((venue) => venue.slug === selectedVenueSlug) ?? null)
      : null;

  const effectiveHighlightedVenueSlug = useMemo(() => {
    if (!highlightedVenueSlug) {
      return null;
    }
    return visibleVenues.some((venue) => venue.slug === highlightedVenueSlug)
      ? highlightedVenueSlug
      : null;
  }, [highlightedVenueSlug, visibleVenues]);

  const handleHighlightVenue = useCallback((slug: string) => {
    setHighlightedVenueSlug(slug);
  }, []);

  const handleClearHighlightVenue = useCallback((slug: string) => {
    setHighlightedVenueSlug((current) => (current === slug ? null : current));
  }, []);

  const handleSearchChange = useCallback((query: string) => {
    const nextState: AtlasUrlState = {
      ...urlStateRef.current,
      q: query,
    };
    urlStateRef.current = nextState;
    setSearchQuery(query);
    syncAtlasUrlHistory(nextState, 'replace');
  }, []);

  const handleSortChange = useCallback((mode: VenueSortMode) => {
    const nextState: AtlasUrlState = {
      ...urlStateRef.current,
      sort: mode,
    };
    urlStateRef.current = nextState;
    setSortMode(mode);
    syncAtlasUrlHistory(nextState, 'replace');
  }, []);

  const handleSelectVenue = useCallback(
    (venue: Venue, trigger: HTMLElement) => {
      lastTriggerRef.current = trigger;
      const nextState: AtlasUrlState = {
        ...urlStateRef.current,
        venue: venue.slug,
      };
      urlStateRef.current = nextState;
      setSelectedVenueSlug(venue.slug);
      setIsMobileSheetOpen(false);
      syncAtlasUrlHistory(nextState, 'push');
    },
    []
  );

  const handleResetLens = useCallback(() => {
    handleSortChange('overall-desc');
  }, [handleSortChange]);

  const handleCloseInspectionSheet = useCallback(() => {
    if (urlStateRef.current.venue !== null) {
      const nextState: AtlasUrlState = {
        ...urlStateRef.current,
        venue: null,
      };
      urlStateRef.current = nextState;
      syncAtlasUrlHistory(nextState, 'push');
    }

    setSelectedVenueSlug(null);
    const trigger = lastTriggerRef.current;
    lastTriggerRef.current = null;

    if (trigger && trigger.isConnected && !trigger.closest('[inert]')) {
      trigger.focus();
      return;
    }

    const isDesktop =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(min-width: 768px)').matches;
    const fallback = isDesktop
      ? desktopRailToggleRef.current
      : mobileSheetToggleRef.current;
    fallback?.focus();
  }, []);

  const handleDismissFromMap = useCallback(() => {
    if (urlStateRef.current.venue !== null) {
      handleCloseInspectionSheet();
    }
  }, [handleCloseInspectionSheet]);

  const isFiltered = searchQuery.trim().length > 0;
  const venueCountLabel = isFiltered
    ? `${visibleVenues.length} of ${venues.length} ${
        venues.length === 1 ? 'Venue' : 'Venues'
      }`
    : `${venues.length} ${venues.length === 1 ? 'Venue' : 'Venues'} recorded`;

  const handleMobileDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y < -DRAG_COMMIT_THRESHOLD_PX) {
      setIsMobileSheetOpen(true);
    } else if (info.offset.y > DRAG_COMMIT_THRESHOLD_PX) {
      setIsMobileSheetOpen(false);
    }
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-atlas-land">
      {/* Full-bleed MapLibre GL touring map */}
      <main className="absolute inset-0">
        <AtlasMapCanvas
          venues={visibleVenues}
          sortMode={sortMode}
          selectedVenue={selectedVenue}
          highlightedVenueSlug={effectiveHighlightedVenueSlug}
          isDesktopRailOpen={isDesktopRailOpen}
          onHighlightVenue={handleHighlightVenue}
          onClearHighlightVenue={handleClearHighlightVenue}
          onSelectVenue={handleSelectVenue}
          onDismissSelectedVenue={handleDismissFromMap}
          onResetLens={handleResetLens}
        />
      </main>

      {/* Single society masthead + desktop collapsible Touring Index rail */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-col gap-2 md:inset-y-4 md:left-4 md:right-auto md:w-96">
        <div className="pointer-events-auto overflow-hidden rounded-lg border border-brass-500/60 shadow-lg">
          <SocietyMasthead />
          <div className="hidden items-center justify-between border-t border-enamel-800 bg-enamel-950/95 px-4 py-2 text-xs text-enamel-100 md:flex">
            <span className="font-medium">{venueCountLabel}</span>
            <button
              ref={desktopRailToggleRef}
              type="button"
              onClick={() => setIsDesktopRailOpen((open) => !open)}
              aria-expanded={isDesktopRailOpen}
              aria-label={
                isDesktopRailOpen
                  ? 'Collapse Touring Index'
                  : 'Expand Touring Index'
              }
              className="cursor-pointer rounded border border-brass-500/60 bg-enamel-800 px-2.5 py-1 text-xs font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 enabled:active:scale-[0.96]"
            >
              {isDesktopRailOpen ? 'Hide index' : 'Show index'}
            </button>
          </div>
        </div>

        <motion.div
          aria-hidden={!isDesktopRailOpen}
          inert={!isDesktopRailOpen}
          initial={false}
          animate={{
            x: isDesktopRailOpen ? 0 : DESKTOP_RAIL_HIDDEN_X,
            opacity: isDesktopRailOpen ? 1 : 0,
          }}
          transition={
            prefersReducedMotion ? { duration: 0.15 } : SHEET_SPRING
          }
          className={`hidden min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-atlas-border bg-atlas-surface shadow-xl md:flex ${
            isDesktopRailOpen ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <aside
            aria-label="Touring Index"
            className="flex min-h-0 flex-1 flex-col"
          >
            {source === 'fixture' ? (
              <div className="border-b border-atlas-border bg-atlas-paper px-4 py-1.5 text-xs text-umber-600">
                Showing local Buckinghamshire fixture data
              </div>
            ) : null}

            <TouringIndexBody
              surfaceId="desktop"
              venues={visibleVenues}
              searchQuery={searchQuery}
              sortMode={sortMode}
              selectedVenueSlug={selectedVenueSlug}
              highlightedVenueSlug={effectiveHighlightedVenueSlug}
              onSearchChange={handleSearchChange}
              onSortChange={handleSortChange}
              onHighlightVenue={handleHighlightVenue}
              onClearHighlightVenue={handleClearHighlightVenue}
              onSelectVenue={handleSelectVenue}
            />
          </aside>
          <SiteFooter variant="compact" />
        </motion.div>
      </div>

      {/* Mobile expandable/draggable bottom sheet */}
      <motion.section
        aria-label="Mobile Touring Index"
        drag={prefersReducedMotion ? false : 'y'}
        dragControls={mobileSheetDragControls}
        dragListener={false}
        dragConstraints={
          isMobileSheetOpen
            ? { top: 0, bottom: MOBILE_SHEET_DRAG_TRAVEL_PX }
            : { top: -MOBILE_SHEET_DRAG_TRAVEL_PX, bottom: 0 }
        }
        dragElastic={0.05}
        dragMomentum={false}
        onDragEnd={handleMobileDragEnd}
        initial={false}
        animate={{
          y: isMobileSheetOpen ? '0%' : 'calc(100% - 4.25rem)',
        }}
        transition={prefersReducedMotion ? { duration: 0.15 } : SHEET_SPRING}
        className="absolute inset-x-0 bottom-0 z-20 flex h-[72dvh] flex-col rounded-t-2xl border-t border-atlas-border bg-atlas-surface shadow-2xl md:hidden"
      >
        <div
          onPointerDown={(event) => {
            if (!prefersReducedMotion) {
              mobileSheetDragControls.start(event);
            }
          }}
          className="flex shrink-0 touch-none flex-col items-center border-b border-atlas-border px-4 pb-2.5 pt-2"
        >
          <span
            aria-hidden="true"
            className="mb-2 h-1 w-10 rounded-full bg-umber-400/50"
          />
          <button
            ref={mobileSheetToggleRef}
            type="button"
            onClick={() => setIsMobileSheetOpen((open) => !open)}
            aria-expanded={isMobileSheetOpen}
            aria-label={
              isMobileSheetOpen
                ? 'Collapse Touring Index sheet'
                : 'Expand Touring Index sheet'
            }
            className="flex w-full cursor-pointer items-center justify-between rounded-md px-1 py-1 text-left transition-[scale,background-color] duration-150 ease-out hover:bg-atlas-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 enabled:active:scale-[0.96]"
          >
            <span className="font-display text-sm font-semibold text-umber-900">
              Touring Index
            </span>
            <span className="text-xs font-medium text-enamel-700">
              {venueCountLabel} · {isMobileSheetOpen ? 'Close' : 'Open'}
            </span>
          </button>
        </div>

        <div
          aria-hidden={!isMobileSheetOpen}
          inert={!isMobileSheetOpen}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TouringIndexBody
            surfaceId="mobile"
            venues={visibleVenues}
            searchQuery={searchQuery}
            sortMode={sortMode}
            selectedVenueSlug={selectedVenueSlug}
            highlightedVenueSlug={effectiveHighlightedVenueSlug}
            onSearchChange={setSearchQuery}
            onSortChange={setSortMode}
            onHighlightVenue={handleHighlightVenue}
            onClearHighlightVenue={handleClearHighlightVenue}
            onSelectVenue={handleSelectVenue}
          />
          <SiteFooter variant="compact" as="div" />
        </div>
      </motion.section>

      <AnimatePresence>
        {selectedVenue ? (
          <InspectionSheet
            key="inspection-sheet"
            venue={selectedVenue}
            totalVenues={venues.length}
            countyAverages={countyAverages}
            onClose={handleCloseInspectionSheet}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
