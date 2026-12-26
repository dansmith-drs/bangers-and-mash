'use client';

import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useId, useRef } from 'react';
import type { CriteriaKey, Venue } from '@/domain/types';
import { formatScore, getPlaqueTierClasses } from './rating-tier';
import { VenueArtwork } from './VenueArtwork';

export interface InspectionSheetProps {
  venue: Venue;
  totalVenues: number;
  onClose: () => void;
}

const SHEET_SPRING = {
  type: 'spring' as const,
  duration: 0.45,
  bounce: 0,
};

const CRITERIA_ITEMS: ReadonlyArray<{ key: CriteriaKey; label: string }> = [
  { key: 'fare', label: 'Fare' },
  { key: 'service', label: 'Service' },
  { key: 'parking', label: 'Parking' },
  { key: 'ambience', label: 'Ambience' },
];

const UK_DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatReviewDate(reviewDate: string | null): string {
  if (!reviewDate) {
    return 'Date not recorded';
  }
  const trimmed = reviewDate.trim();
  if (!trimmed) {
    return 'Date not recorded';
  }

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const date = new Date(Date.UTC(year, month, day));
    if (!Number.isNaN(date.getTime())) {
      return UK_DATE_FORMATTER.format(date);
    }
  }

  return trimmed;
}

function getSafeWebsiteUrl(websiteUrl: string | null): string | null {
  if (!websiteUrl) {
    return null;
  }
  try {
    const parsed = new URL(websiteUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function InspectionSheet({
  venue,
  totalVenues,
  onClose,
}: InspectionSheetProps) {
  const headingId = useId();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, [venue.slug]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const formattedOverall = formatScore(venue.review.overallRating);
  const formattedDate = formatReviewDate(venue.review.reviewDate);
  const safeWebsiteUrl = getSafeWebsiteUrl(venue.websiteUrl);

  return (
    <motion.section
      role="dialog"
      aria-modal="false"
      aria-labelledby={headingId}
      initial={
        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 36, y: 0 }
      }
      animate={{
        opacity: 1,
        x: 0,
        y: 0,
        transition: prefersReducedMotion ? { duration: 0.15 } : SHEET_SPRING,
      }}
      exit={{
        opacity: 0,
        x: prefersReducedMotion ? 0 : 16,
        transition: {
          duration: prefersReducedMotion ? 0.1 : 0.15,
          ease: 'easeOut',
        },
      }}
      className="fixed inset-x-0 bottom-0 z-30 flex max-h-[84dvh] flex-col overflow-hidden rounded-t-2xl border-t border-atlas-border bg-atlas-surface shadow-2xl md:inset-y-4 md:left-auto md:right-4 md:max-h-none md:w-[26rem] md:rounded-lg md:border"
    >
      {/* Enamel inspection header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-enamel-800 bg-enamel-900 px-4 py-3 text-atlas-surface">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded border border-brass-500/70 bg-enamel-950 px-2 py-0.5 tabular-nums font-semibold text-brass-200">
            Rank #{venue.rank} of {totalVenues}
          </span>
          <span className="text-enamel-100/80">Inspection record</span>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close inspection sheet"
          className="inline-flex cursor-pointer items-center gap-1 rounded border border-brass-500/60 bg-enamel-800 px-2.5 py-1 text-xs font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 enabled:active:scale-[0.96]"
        >
          <span>Close</span>
          <span aria-hidden="true">×</span>
        </button>
      </div>

      {/* Scrollable verdict body */}
      <div className="flex-1 overflow-y-auto">
        <VenueArtwork venue={venue} />

        <div className="space-y-5 p-5">
          {/* Venue title & headline rating */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id={headingId}
                className="font-display text-2xl font-semibold leading-tight text-umber-900"
              >
                {venue.name}
              </h2>
              {venue.subHeading ? (
                <p className="mt-1 text-sm text-umber-600">
                  {venue.subHeading}
                </p>
              ) : null}
            </div>

            <div className="shrink-0 text-right">
              <div
                className={`inline-flex items-baseline gap-1 rounded-md border-2 px-3 py-1.5 tabular-nums ${getPlaqueTierClasses(
                  venue.review.overallRating
                )}`}
                aria-label={`Overall rating ${formattedOverall} out of 10`}
              >
                <span className="text-lg font-bold leading-none">
                  {formattedOverall}
                </span>
                <span className="text-xs opacity-80">/ 10</span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-umber-600">
                Overall Rating
              </p>
            </div>
          </div>

          {/* Visit date & external website */}
          <dl className="grid grid-cols-2 gap-3 rounded-md border border-atlas-border bg-atlas-paper px-3.5 py-2.5 text-xs">
            <div>
              <dt className="font-medium text-umber-600">Date of visit</dt>
              <dd className="mt-0.5 font-semibold text-umber-900">
                {formattedDate}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-umber-600">Venue website</dt>
              <dd className="mt-0.5">
                {safeWebsiteUrl ? (
                  <a
                    href={safeWebsiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-enamel-700 underline decoration-enamel-700/40 underline-offset-2 transition-colors duration-150 hover:text-enamel-900 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
                  >
                    Visit venue website
                  </a>
                ) : (
                  <span className="text-umber-600">No website listed</span>
                )}
              </dd>
            </div>
          </dl>

          {/* Four Criteria Scores */}
          <div>
            <h3 className="font-display text-sm font-semibold text-umber-900">
              Criteria Scores
            </h3>
            <dl className="mt-2.5 grid grid-cols-2 gap-2.5">
              {CRITERIA_ITEMS.map(({ key, label }) => {
                const score = venue.review.criteriaScores[key];
                const formatted = formatScore(score);
                const percent =
                  score !== null
                    ? Math.max(0, Math.min(100, (score / 10) * 100))
                    : 0;

                return (
                  <div
                    key={key}
                    className="rounded-md border border-atlas-border bg-atlas-paper/70 px-3 py-2"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-xs font-medium text-umber-600">
                        {label}
                      </dt>
                      <dd
                        className="tabular-nums text-sm font-bold text-umber-900"
                        aria-label={
                          score !== null
                            ? `${label} score ${formatted} out of 10`
                            : `${label} score not recorded`
                        }
                      >
                        {formatted}
                      </dd>
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-umber-200/70"
                    >
                      <div
                        className="h-full rounded-full bg-enamel-700"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </dl>
          </div>

          {/* Reviewers' verbatim writtenReview */}
          <div>
            <h3 className="font-display text-sm font-semibold text-umber-900">
              Kevin &amp; Roger’s Verdict
            </h3>
            {venue.review.reviewParagraphs.length > 0 ? (
              <div className="mt-2 space-y-3 text-sm leading-relaxed text-umber-800">
                {venue.review.reviewParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm italic text-umber-600">
                No written verdict recorded for this visit.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Footer permalink */}
      <div className="shrink-0 border-t border-atlas-border bg-atlas-paper px-5 py-3">
        <Link
          href={`/reviews/${venue.slug}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-brass-500/70 bg-enamel-900 px-4 py-2 text-sm font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 focus-visible:ring-offset-2 focus-visible:ring-offset-atlas-paper active:scale-[0.96]"
        >
          <span>Open full review</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </motion.section>
  );
}
