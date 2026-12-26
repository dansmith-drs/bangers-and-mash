import type { Map as MapLibreMap } from 'maplibre-gl';
import type { Venue } from '@/domain/types';

export const OPENFREEMAP_STYLE_URL =
  'https://tiles.openfreemap.org/styles/positron';

/** Centered on Buckinghamshire & the Chilterns (lng, lat). */
export const BUCKINGHAMSHIRE_CENTER: [number, number] = [-0.76, 51.66];
export const DEFAULT_ZOOM = 10.2;

/**
 * Concrete hex values for MapLibre paint properties (which cannot read CSS var()).
 * Keep in sync with `--color-atlas-*` and `--color-umber-*` in `src/app/globals.css`.
 */
export const CARTOGRAPHIC_PALETTE = {
  land: '#EAE6DC',
  water: '#CAD9D8',
  woodland: '#D7E0D3',
  roadMajor: '#FFFFFF',
  roadMinor: '#F5F2EB',
  roadCasing: '#D9D3C7',
  labelPrimary: '#3B2214',
  labelSecondary: '#634433',
  labelHalo: '#F5F2EB',
} as const;

export type MappableVenue = Venue & { latitude: number; longitude: number };

export function hasCoordinates(venue: Venue): venue is MappableVenue {
  return venue.latitude !== null && venue.longitude !== null;
}

export type LngLatBoundsTuple = [[number, number], [number, number]];

export function computeVenueBounds(venues: Venue[]): LngLatBoundsTuple | null {
  const coords = venues.filter(hasCoordinates);

  if (coords.length === 0) {
    return null;
  }

  let minLng = coords[0].longitude;
  let maxLng = coords[0].longitude;
  let minLat = coords[0].latitude;
  let maxLat = coords[0].latitude;

  for (const venue of coords) {
    if (venue.longitude < minLng) minLng = venue.longitude;
    if (venue.longitude > maxLng) maxLng = venue.longitude;
    if (venue.latitude < minLat) minLat = venue.latitude;
    if (venue.latitude > maxLat) maxLat = venue.latitude;
  }

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

function safeSetPaint(
  map: MapLibreMap,
  layerId: string,
  property: Parameters<MapLibreMap['setPaintProperty']>[1],
  value: string
): void {
  try {
    map.setPaintProperty(layerId, property, value);
  } catch {
    // Ignore layers whose paint schema differs across vector tile updates
  }
}

/**
 * Retunes the keyless OpenFreeMap Positron style to the County Touring Atlas
 * cartographic palette so roads and terrain provide calm context beneath plaques.
 */
export function applyCartographicPalette(map: MapLibreMap): void {
  const style = map.getStyle();
  if (!style?.layers) {
    return;
  }

  for (const layer of style.layers) {
    const id = layer.id.toLowerCase();

    if (layer.type === 'background') {
      safeSetPaint(map, layer.id, 'background-color', CARTOGRAPHIC_PALETTE.land);
    } else if (layer.type === 'fill') {
      if (id.includes('water')) {
        safeSetPaint(map, layer.id, 'fill-color', CARTOGRAPHIC_PALETTE.water);
      } else if (
        id.includes('park') ||
        id.includes('wood') ||
        id.includes('forest') ||
        id.includes('grass') ||
        id.includes('landcover')
      ) {
        safeSetPaint(
          map,
          layer.id,
          'fill-color',
          CARTOGRAPHIC_PALETTE.woodland
        );
      }
    } else if (layer.type === 'line') {
      if (id.includes('water') || id.includes('river')) {
        safeSetPaint(map, layer.id, 'line-color', CARTOGRAPHIC_PALETTE.water);
      } else if (id.includes('casing')) {
        safeSetPaint(
          map,
          layer.id,
          'line-color',
          CARTOGRAPHIC_PALETTE.roadCasing
        );
      } else if (id.includes('road') || id.includes('highway')) {
        const isMajor =
          id.includes('motorway') ||
          id.includes('trunk') ||
          id.includes('primary') ||
          id.includes('secondary');
        safeSetPaint(
          map,
          layer.id,
          'line-color',
          isMajor
            ? CARTOGRAPHIC_PALETTE.roadMajor
            : CARTOGRAPHIC_PALETTE.roadMinor
        );
      }
    } else if (layer.type === 'symbol') {
      if (id.includes('place') || id.includes('label')) {
        const isPrimary = id.includes('city') || id.includes('town');
        safeSetPaint(
          map,
          layer.id,
          'text-color',
          isPrimary
            ? CARTOGRAPHIC_PALETTE.labelPrimary
            : CARTOGRAPHIC_PALETTE.labelSecondary
        );
        safeSetPaint(
          map,
          layer.id,
          'text-halo-color',
          CARTOGRAPHIC_PALETTE.labelHalo
        );
      }
    }
  }
}
