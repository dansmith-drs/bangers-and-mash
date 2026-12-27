'use client';

import {
  motion,
  type PanInfo,
  useDragControls,
  useReducedMotion,
} from 'motion/react';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { CopyLinkButton } from '@/components/CopyLinkButton';
import { CriteriaScoreBars } from '@/components/CriteriaScoreBars';
import {
  formatReviewDate,
  getSafeWebsiteUrl,
} from '@/domain/review-format';
import type { CriteriaScores, Venue } from '@/domain/types';
import { formatScore, getPlaqueTierClasses } from './rating-tier';
import { VenueArtwork } from './VenueArtwork';

export interface InspectionSheetProps {
  venue: Venue;
  totalVenues: number;
  countyAverages: CriteriaScores;
  onClose: () => void;
}

const SHEET_SPRING = {
  type: 'spring' as const,
  duration: 0.45,
  bounce: 0,
};

const DRAG_DISMISS_THRESHOLD_PX = 64;
const DRAG_DISMISS_VELOCITY_PX = 400;

function isDesktopViewport(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  return window.matchMedia('(min-width: 768px)').matches;
}

export function InspectionSheet({
  venue,
  totalVenues,
  countyAverages,
  onClose,
}: InspectionSheetProps) {
  const headingId = useId();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const sheetDragControls = useDragControls();
  const [isDesktop, setIsDesktop] = useState(isDesktopViewport);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }

    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      setIsDesktop(event.matches);
    };

    setIsDesktop(mediaQuery.matches);
    mediaQuery.addEventListener?.('change', handleViewportChange);
    return () => {
      mediaQuery.removeEventListener?.('change', handleViewportChange);
    };
  }, []);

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
  const canDragMobileSheet = !prefersReducedMotion && !isDesktop;

  const handleMobileSheetDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (
      info.offset.y > DRAG_DISMISS_THRESHOLD_PX ||
      info.velocity.y > DRAG_DISMISS_VELOCITY_PX
    ) {
      onClose();
    }
  };

  return (
    <div className="contents">
      {/* Subtle mobile backdrop separating the sheet from the masthead and allowing tap-to-dismiss */}
      <motion.div
        aria-hidden="true"
        data-testid="inspection-sheet-backdrop"
        initial={{ opacity: 0 }}
        animate={{
          opacity: 1,
          transition: { duration: prefersReducedMotion ? 0.1 : 0.2 },
        }}
        exit={{
          opacity: 0,
          transition: { duration: prefersReducedMotion ? 0.1 : 0.15 },
        }}
        onClick={onClose}
        className="fixed inset-0 z-[25] bg-enamel-950/35 backdrop-blur-[1px] md:hidden"
      />

      <motion.section
        role="dialog"
        aria-modal="false"
        aria-labelledby={headingId}
        drag={canDragMobileSheet ? 'y' : false}
        dragControls={sheetDragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 400 }}
        dragElastic={{ top: 0.04, bottom: 0.12 }}
        dragMomentum={false}
        dragSnapToOrigin
        onDragEnd={handleMobileSheetDragEnd}
        initial={
          prefersReducedMotion
            ? { opacity: 0 }
            : isDesktop
              ? { opacity: 0, x: 36, y: 0 }
              : { opacity: 0, x: 0, y: 36 }
        }
        animate={{
          opacity: 1,
          x: 0,
          y: 0,
          transition: prefersReducedMotion ? { duration: 0.15 } : SHEET_SPRING,
        }}
        exit={{
          opacity: 0,
          x: prefersReducedMotion ? 0 : isDesktop ? 16 : 0,
          y: prefersReducedMotion ? 0 : isDesktop ? 0 : 16,
          transition: {
            duration: prefersReducedMotion ? 0.1 : 0.15,
            ease: 'easeOut',
          },
        }}
        className="fixed inset-x-0 bottom-0 z-30 flex max-h-[84dvh] flex-col overflow-hidden rounded-t-2xl border-t border-atlas-border bg-atlas-surface shadow-2xl md:inset-y-4 md:left-auto md:right-4 md:max-h-none md:w-[26rem] md:rounded-lg md:border"
      >
        {/* Mobile swipe-down drag handle */}
        <div
          data-testid="inspection-sheet-drag-handle"
          onPointerDown={(event) => {
            if (canDragMobileSheet) {
              sheetDragControls.start(event);
            }
          }}
          className="flex shrink-0 touch-none justify-center bg-enamel-900 pb-1 pt-2 md:hidden"
        >
          <span
            aria-hidden="true"
            className="h-1 w-10 rounded-full bg-brass-400/60"
          />
        </div>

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
            <div className="mt-2.5">
              <CriteriaScoreBars
                criteriaScores={venue.review.criteriaScores}
                countyAverages={countyAverages}
                variant="sheet"
              />
            </div>
          </div>

          {/* Reviewers' verbatim writtenReview */}
          <div>
            <h3 className="font-display text-sm font-semibold text-umber-900">
              Kevin and Roger’s Verdict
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

      {/* Footer permalink & sharing */}
      <div className="flex shrink-0 items-center gap-2.5 border-t border-atlas-border bg-atlas-paper px-5 py-3">
        <CopyLinkButton path={`/reviews/${venue.slug}`} className="shrink-0" />
        <Link
          href={`/reviews/${venue.slug}`}
          className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-md border border-brass-500/70 bg-enamel-900 px-4 py-2 text-sm font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 focus-visible:ring-offset-2 focus-visible:ring-offset-atlas-paper active:scale-[0.96]"
        >
          <span>Open full review</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
      </motion.section>
    </div>
  );
}
