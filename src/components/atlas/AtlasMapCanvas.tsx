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
  onSelectVenue?: (venue: Venue) => void;
}

interface MountedMarker {
  venue: MappableVenue;
  element: HTMLDivElement;
}

const DESKTOP_RAIL_LEFT_PADDING_PX = 424;

function matchesMediaQuery(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
}

export function AtlasMapCanvas({ venues, onSelectVenue }: AtlasMapCanvasProps) {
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
            onSelect={onSelectVenue}
          />,
          element,
          venue.slug
        )
      )}
    </section>
  );
}
