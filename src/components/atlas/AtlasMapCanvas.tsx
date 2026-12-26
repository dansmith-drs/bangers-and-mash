'use client';

import * as maplibregl from 'maplibre-gl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Venue } from '@/domain/types';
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
  selectedVenue?: Venue | null;
  highlightedVenueSlug?: string | null;
  isDesktopRailOpen?: boolean;
  onHighlightVenue?: (slug: string) => void;
  onClearHighlightVenue?: (slug: string) => void;
  onSelectVenue?: (venue: Venue, trigger: HTMLElement) => void;
}

interface MountedMarker {
  venue: MappableVenue;
  element: HTMLDivElement;
}

const DESKTOP_RAIL_LEFT_PADDING_PX = 424;
const DESKTOP_SHEET_RIGHT_PADDING_PX = 448;
const SELECTED_VENUE_MIN_ZOOM = 12.2;
const GLIDE_DURATION_MS = 650;

function matchesMediaQuery(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

export function AtlasMapCanvas({
  venues,
  selectedVenue = null,
  highlightedVenueSlug = null,
  isDesktopRailOpen = true,
  onHighlightVenue,
  onClearHighlightVenue,
  onSelectVenue,
}: AtlasMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mountedMarkers, setMountedMarkers] = useState<MountedMarker[]>([]);

  const mappableVenues = useMemo(
    () => venues.filter(hasCoordinates),
    [venues]
  );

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

    mapRef.current = map;

    return () => {
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // Mount interactive venue plaques onto MapLibre markers and fit bounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const instances: maplibregl.Marker[] = [];
    const nextMounted: MountedMarker[] = [];

    for (const venue of mappableVenues) {
      const element = document.createElement('div');
      element.className = 'venue-plaque-marker';

      const marker = new maplibregl.Marker({
        element,
        anchor: 'bottom',
      })
        .setLngLat([venue.longitude, venue.latitude])
        .addTo(map);

      instances.push(marker);
      nextMounted.push({ venue, element });
    }

    setMountedMarkers(nextMounted);

    const bounds = computeVenueBounds(mappableVenues);
    if (bounds) {
      const reduceMotion = matchesMediaQuery(
        '(prefers-reduced-motion: reduce)'
      );
      const isDesktop = matchesMediaQuery('(min-width: 768px)');

      map.fitBounds(bounds, {
        padding: {
          top: 88,
          right: 64,
          bottom: 120,
          left: isDesktop ? DESKTOP_RAIL_LEFT_PADDING_PX : 48,
        },
        maxZoom: 11.5,
        duration: reduceMotion ? 0 : 450,
      });
    }

    return () => {
      for (const marker of instances) {
        marker.remove();
      }
    };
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
    const currentZoom = typeof map.getZoom === 'function' ? map.getZoom() : DEFAULT_ZOOM;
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

  return (
    <section
      role="region"
      aria-label="Buckinghamshire touring map"
      className="relative h-full w-full bg-atlas-land"
    >
      <div ref={containerRef} className="h-full w-full" />
      {mountedMarkers.map(({ venue, element }) =>
        createPortal(
          <VenuePlaque
            key={venue.slug}
            venue={venue}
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
