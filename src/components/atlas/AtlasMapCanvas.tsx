'use client';

import * as maplibregl from 'maplibre-gl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Venue } from '@/domain/types';
import { getActiveVenueLens, type VenueSortMode } from '@/domain/venue-query';
import {
  applyCartographicPalette,
  BUCKINGHAMSHIRE_CENTER,
  computeVenueBounds,
  DEFAULT_ZOOM,
  hasCoordinates,
  type MappableVenue,
  OPENFREEMAP_STYLE_URL,
} from '@/lib/map-style';
import { VenuePlaque } from './VenuePlaque';

export interface AtlasMapCanvasProps {
  venues: Venue[];
  sortMode?: VenueSortMode;
  selectedVenue?: Venue | null;
  highlightedVenueSlug?: string | null;
  isDesktopRailOpen?: boolean;
  onHighlightVenue?: (slug: string) => void;
  onClearHighlightVenue?: (slug: string) => void;
  onSelectVenue?: (venue: Venue, trigger: HTMLElement) => void;
  onDismissSelectedVenue?: () => void;
  onResetLens?: () => void;
}

interface MountedMarker {
  venue: MappableVenue;
  element: HTMLDivElement;
}

interface MarkerRecord {
  marker: maplibregl.Marker;
  element: HTMLDivElement;
}

const DESKTOP_RAIL_LEFT_PADDING_PX = 424;
const DESKTOP_SHEET_RIGHT_PADDING_PX = 448;
const SELECTED_VENUE_MIN_ZOOM = 12.2;
const GLIDE_DURATION_MS = 650;
const FIT_BOUNDS_MAX_ZOOM = 11.5;
const FIT_BOUNDS_DURATION_MS = 450;

function matchesMediaQuery(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

function fitMapToVenues(
  map: maplibregl.Map,
  venues: readonly Venue[],
  options: { isDesktopRailOpen: boolean; hasOpenSheet: boolean }
): boolean {
  const bounds = computeVenueBounds([...venues]);
  if (!bounds) {
    return false;
  }

  const reduceMotion = matchesMediaQuery('(prefers-reduced-motion: reduce)');
  const isDesktop = matchesMediaQuery('(min-width: 768px)');

  map.fitBounds(bounds, {
    padding: {
      top: 88,
      right:
        isDesktop && options.hasOpenSheet
          ? DESKTOP_SHEET_RIGHT_PADDING_PX
          : 64,
      bottom: 120,
      left:
        isDesktop && options.isDesktopRailOpen
          ? DESKTOP_RAIL_LEFT_PADDING_PX
          : 48,
    },
    maxZoom: FIT_BOUNDS_MAX_ZOOM,
    duration: reduceMotion ? 0 : FIT_BOUNDS_DURATION_MS,
  });

  return true;
}

export function AtlasMapCanvas({
  venues,
  sortMode = 'overall-desc',
  selectedVenue = null,
  highlightedVenueSlug = null,
  isDesktopRailOpen = true,
  onHighlightVenue,
  onClearHighlightVenue,
  onSelectVenue,
  onDismissSelectedVenue,
  onResetLens,
}: AtlasMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRecordsRef = useRef<Map<string, MarkerRecord>>(new Map());
  const hasFittedInitialBoundsRef = useRef(false);
  const onDismissSelectedVenueRef = useRef(onDismissSelectedVenue);
  const [mountedMarkers, setMountedMarkers] = useState<MountedMarker[]>([]);

  useEffect(() => {
    onDismissSelectedVenueRef.current = onDismissSelectedVenue;
  }, [onDismissSelectedVenue]);

  const mappableVenues = useMemo(
    () => venues.filter(hasCoordinates),
    [venues]
  );
  const activeLens = useMemo(() => getActiveVenueLens(sortMode), [sortMode]);

  // Initialize MapLibre GL once for the canvas lifetime
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    if (typeof maplibregl.setWorkerUrl === 'function') {
      const version =
        typeof maplibregl.getVersion === 'function'
          ? maplibregl.getVersion()
          : '';
      maplibregl.setWorkerUrl(
        version
          ? `/maplibre-gl-worker.mjs?v=${encodeURIComponent(version)}`
          : '/maplibre-gl-worker.mjs'
      );
    }

    const map = new maplibregl.Map({
      container,
      style: OPENFREEMAP_STYLE_URL,
      center: BUCKINGHAMSHIRE_CENTER,
      zoom: DEFAULT_ZOOM,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'bottom-right'
    );
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right'
    );

    map.on('style.load', () => {
      applyCartographicPalette(map);
    });

    map.on('click', (event) => {
      const target = (
        event as { originalEvent?: { target?: EventTarget | null } } | undefined
      )?.originalEvent?.target;
      if (
        target instanceof Element &&
        target.closest('.venue-plaque-marker, .maplibregl-ctrl')
      ) {
        return;
      }
      onDismissSelectedVenueRef.current?.();
    });

    mapRef.current = map;

    const markerRecords = markerRecordsRef.current;

    return () => {
      for (const record of markerRecords.values()) {
        record.marker.remove();
      }
      markerRecords.clear();
      mapRef.current = null;
      hasFittedInitialBoundsRef.current = false;
      map.remove();
    };
  }, []);

  // Reconcile interactive venue plaques onto MapLibre markers by slug so unchanged markers stay mounted
  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const records = markerRecordsRef.current;
    const nextSlugs = new Set(mappableVenues.map((venue) => venue.slug));

    for (const [slug, record] of records.entries()) {
      if (!nextSlugs.has(slug)) {
        record.marker.remove();
        records.delete(slug);
      }
    }

    const nextMounted: MountedMarker[] = [];

    for (const venue of mappableVenues) {
      let record = records.get(venue.slug);
      if (!record) {
        const element = document.createElement('div');
        element.className = 'venue-plaque-marker';

        const marker = new maplibregl.Marker({
          element,
          anchor: 'bottom',
        })
          .setLngLat([venue.longitude, venue.latitude])
          .addTo(map);

        record = { marker, element };
        records.set(venue.slug, record);
      } else {
        record.marker.setLngLat([venue.longitude, venue.latitude]);
      }

      nextMounted.push({ venue, element: record.element });
    }

    setMountedMarkers(nextMounted);

    if (!hasFittedInitialBoundsRef.current) {
      if (
        fitMapToVenues(map, mappableVenues, {
          isDesktopRailOpen: true,
          hasOpenSheet: false,
        })
      ) {
        hasFittedInitialBoundsRef.current = true;
      }
    }
  }, [mappableVenues]);

  // Elevate highlighted or selected plaques above neighbouring markers
  useEffect(() => {
    for (const { venue, element } of mountedMarkers) {
      if (selectedVenue?.slug === venue.slug) {
        element.style.zIndex = '30';
      } else if (highlightedVenueSlug === venue.slug) {
        element.style.zIndex = '20';
      } else {
        element.style.zIndex = '';
      }
    }
  }, [mountedMarkers, highlightedVenueSlug, selectedVenue]);

  // Glide camera to selected venue (or jump instantly under reduced motion)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedVenue || !hasCoordinates(selectedVenue)) {
      return;
    }

    const reduceMotion = matchesMediaQuery('(prefers-reduced-motion: reduce)');
    const isDesktop = matchesMediaQuery('(min-width: 768px)');
    const currentZoom =
      typeof map.getZoom === 'function' ? map.getZoom() : DEFAULT_ZOOM;
    const targetZoom = Math.max(currentZoom, SELECTED_VENUE_MIN_ZOOM);

    const cameraOptions = {
      center: [selectedVenue.longitude, selectedVenue.latitude] as [
        number,
        number,
      ],
      zoom: targetZoom,
      padding: isDesktop
        ? {
            top: 64,
            bottom: 64,
            left: isDesktopRailOpen ? DESKTOP_RAIL_LEFT_PADDING_PX : 48,
            right: DESKTOP_SHEET_RIGHT_PADDING_PX,
          }
        : {
            top: 48,
            bottom: 320,
            left: 24,
            right: 24,
          },
    };

    if (reduceMotion) {
      map.jumpTo(cameraOptions);
    } else {
      map.easeTo({
        ...cameraOptions,
        duration: GLIDE_DURATION_MS,
      });
    }
  }, [selectedVenue, isDesktopRailOpen]);

  const handleFitCounty = useCallback(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    fitMapToVenues(map, mappableVenues, {
      isDesktopRailOpen,
      hasOpenSheet: selectedVenue !== null,
    });
  }, [mappableVenues, isDesktopRailOpen, selectedVenue]);

  return (
    <section
      role="region"
      aria-label="Buckinghamshire touring map"
      data-sheet-open={selectedVenue ? 'true' : 'false'}
      className="atlas-map-surface relative h-full w-full bg-atlas-land"
    >
      <div ref={containerRef} className="h-full w-full" />

      <button
        type="button"
        onClick={handleFitCounty}
        disabled={mappableVenues.length === 0}
        aria-label="Fit county"
        className={`pointer-events-auto absolute bottom-[11.875rem] right-2.5 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-brass-500/70 bg-enamel-950/95 px-2.5 py-1.5 text-xs font-semibold text-atlas-surface shadow-md transition-[right,scale,background-color] duration-200 ease-out hover:bg-enamel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 enabled:active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none md:bottom-[7.125rem] ${
          selectedVenue ? 'md:right-[27.625rem]' : 'md:right-2.5'
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5 text-brass-400"
        >
          <path d="M2.5 6V2.5H6" />
          <path d="M13.5 6V2.5H10" />
          <path d="M2.5 10V13.5H6" />
          <path d="M13.5 10V13.5H10" />
        </svg>
        <span>Fit county</span>
      </button>

      {activeLens.isCriterion ? (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-auto absolute right-3 top-36 z-10 flex items-center gap-2 rounded-md border border-brass-500/80 bg-enamel-950/95 px-3 py-1.5 text-xs text-atlas-surface shadow-lg md:top-4 ${
            selectedVenue ? 'md:right-[27.5rem]' : 'md:right-4'
          }`}
        >
          <span>
            Map plaques:{' '}
            <strong className="font-semibold text-brass-400">
              {activeLens.label} score
            </strong>
          </span>
          {onResetLens ? (
            <button
              type="button"
              onClick={onResetLens}
              className="cursor-pointer rounded border border-brass-500/60 bg-enamel-800 px-2 py-0.5 text-[11px] font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 enabled:active:scale-[0.96]"
            >
              Overall
            </button>
          ) : null}
        </div>
      ) : null}

      {mountedMarkers.map(({ venue, element }) =>
        createPortal(
          <VenuePlaque
            key={venue.slug}
            venue={venue}
            lens={activeLens}
            isHighlighted={highlightedVenueSlug === venue.slug}
            isSelected={selectedVenue?.slug === venue.slug}
            onHighlight={onHighlightVenue}
            onClearHighlight={onClearHighlightVenue}
            onSelect={onSelectVenue}
          />,
          element,
          venue.slug
        )
      )}
    </section>
  );
}
