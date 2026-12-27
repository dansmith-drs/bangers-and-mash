'use client';

import { useEffect, useState } from 'react';
import type { Venue } from '@/domain/types';

export interface VenueArtworkProps {
  venue: Venue;
}

export function VenueArtwork({ venue }: VenueArtworkProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [venue.slug, venue.mainImageUrl]);

  const showPhoto = Boolean(venue.mainImageUrl) && !imageFailed;

  if (showPhoto && venue.mainImageUrl) {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-atlas-border bg-enamel-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={venue.mainImageUrl}
          alt={`${venue.name} — bangers and mash`}
          loading="lazy"
          decoding="async"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={`Illustrated venue sign for ${venue.name}`}
      className="relative flex h-24 w-full items-center justify-center overflow-hidden border-b border-atlas-border bg-enamel-900 px-6 py-4 text-atlas-surface sm:h-28"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 360 112"
        className="pointer-events-none absolute inset-0 h-full w-full"
        preserveAspectRatio="none"
      >
        {/* Outer & inner gilded enamel pub-sign rules */}
        <rect
          x="10"
          y="10"
          width="340"
          height="92"
          rx="8"
          fill="none"
          stroke="#C89B2B"
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <rect
          x="16"
          y="16"
          width="328"
          height="80"
          rx="5"
          fill="none"
          stroke="#C89B2B"
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        {/* Subtle touring-compass corner marks */}
        <circle cx="24" cy="24" r="2.25" fill="#C89B2B" fillOpacity="0.7" />
        <circle cx="336" cy="24" r="2.25" fill="#C89B2B" fillOpacity="0.7" />
        <circle cx="24" cy="88" r="2.25" fill="#C89B2B" fillOpacity="0.7" />
        <circle cx="336" cy="88" r="2.25" fill="#C89B2B" fillOpacity="0.7" />
      </svg>

      {/* Atmospheric flanking rules + bespoke geometric plate & cutlery crest */}
      <div className="relative flex items-center gap-4">
        <span
          aria-hidden="true"
          className="h-px w-10 bg-brass-500/50 sm:w-16"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 64 40"
          className="h-10 w-16 text-brass-400"
          fill="none"
        >
          <circle
            cx="32"
            cy="20"
            r="15"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <circle
            cx="32"
            cy="20"
            r="10.5"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {/* Fork (left) */}
          <path
            d="M10 9v9m0 0v13m-2.5-22v6.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5V9"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Knife (right) */}
          <path
            d="M54 9v22m0-22c2.2 2.2 2.2 8 0 11"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Stylised bangers & mash emblem in plate */}
          <path
            d="M25.5 22.5c2-3.5 11-3.5 13 0"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M26 17.5c3.5-2.5 8.5-2.5 12 0"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <span
          aria-hidden="true"
          className="h-px w-10 bg-brass-500/50 sm:w-16"
        />
      </div>
    </div>
  );
}
