import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  formatScore,
  getPlaqueTierClasses,
} from '@/components/atlas/rating-tier';
import { VenueArtwork } from '@/components/atlas/VenueArtwork';
import { CopyLinkButton } from '@/components/CopyLinkButton';
import { CriteriaScoreBars } from '@/components/CriteriaScoreBars';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { getVenues } from '@/data/sheets-gateway';
import { formatReviewDate, getSafeHttpUrl } from '@/domain/review-format';
import type { CriteriaScores, Venue } from '@/domain/types';
import { computeCriteriaAverages } from '@/domain/venue-query';

export const revalidate = 300;

interface ReviewPageProps {
  params: Promise<{ slug: string }>;
}

async function getVenueForSlug(slug: string): Promise<{
  venue: Venue | undefined;
  previousVenue: Venue | null;
  nextVenue: Venue | null;
  totalVenues: number;
  countyAverages: CriteriaScores;
}> {
  const { venues } = await getVenues();
  const venueIndex = venues.findIndex((entry) => entry.slug === slug);
  return {
    venue: venueIndex >= 0 ? venues[venueIndex] : undefined,
    previousVenue: venueIndex > 0 ? venues[venueIndex - 1] : null,
    nextVenue:
      venueIndex >= 0 && venueIndex < venues.length - 1
        ? venues[venueIndex + 1]
        : null,
    totalVenues: venues.length,
    countyAverages: computeCriteriaAverages(venues),
  };
}

function buildReviewDescription(venue: Venue, totalVenues: number): string {
  const formattedOverall = formatScore(venue.review.overallRating);
  const locationSuffix = venue.subHeading ? ` (${venue.subHeading})` : '';
  return `Kevin and Roger rated ${venue.name}${locationSuffix} ${formattedOverall}/10 (Rank #${venue.rank} of ${totalVenues}) for bangers and mash.`;
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const { venues } = await getVenues();
  return venues.map((venue) => ({ slug: venue.slug }));
}

export async function generateMetadata({
  params,
}: ReviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { venue, totalVenues } = await getVenueForSlug(slug);

  if (!venue) {
    return {
      title: 'Review Not Found — Bangers and Mash',
      description:
        'This Venue Review could not be found in Kevin and Roger’s Buckinghamshire touring record.',
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = `${venue.name} — Bangers and Mash`;
  const description = buildReviewDescription(venue, totalVenues);
  const safeImageUrl = getSafeHttpUrl(venue.mainImageUrl);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      url: `/reviews/${venue.slug}`,
      siteName: 'Bangers and Mash',
      ...(safeImageUrl
        ? {
            images: [
              {
                url: safeImageUrl,
                alt: `${venue.name} — bangers and mash`,
              },
            ],
          }
        : {}),
    },
  };
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { slug } = await params;
  const { venue, previousVenue, nextVenue, totalVenues, countyAverages } =
    await getVenueForSlug(slug);

  if (!venue) {
    notFound();
  }

  const formattedOverall = formatScore(venue.review.overallRating);
  const formattedDate = formatReviewDate(venue.review.reviewDate);
  const safeWebsiteUrl = getSafeHttpUrl(venue.websiteUrl);
  const atlasVenueHref = `/?venue=${encodeURIComponent(venue.slug)}`;

  return (
    <div className="flex min-h-screen flex-col bg-atlas-paper text-umber-800">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={atlasVenueHref}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-enamel-800 transition-colors duration-150 hover:text-enamel-950 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
          >
            <span aria-hidden="true">←</span>
            <span>View on touring atlas</span>
          </Link>
          <CopyLinkButton path={`/reviews/${venue.slug}`} />
        </div>

        <article className="overflow-hidden rounded-lg border border-atlas-border bg-atlas-surface shadow-sm">
          <VenueArtwork venue={venue} />

          <div className="space-y-8 p-6 sm:p-8">
            {/* Title, rank, and headline Overall Rating */}
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <p className="inline-flex items-center rounded border border-brass-500/70 bg-enamel-900 px-2.5 py-0.5 tabular-nums text-xs font-semibold text-brass-200">
                  Rank #{venue.rank} of {totalVenues}
                </p>

                <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-umber-900 sm:text-4xl">
                  {venue.name}
                </h1>

                {venue.subHeading ? (
                  <p className="mt-1.5 text-base text-umber-600">
                    {venue.subHeading}
                  </p>
                ) : null}
              </div>

              <div className="shrink-0 sm:text-right">
                <div
                  className={`inline-flex items-baseline gap-1.5 rounded-md border-2 px-4 py-2 tabular-nums ${getPlaqueTierClasses(
                    venue.review.overallRating
                  )}`}
                  aria-label={`Overall rating ${formattedOverall} out of 10`}
                >
                  <span className="text-2xl font-bold leading-none">
                    {formattedOverall}
                  </span>
                  <span className="text-sm opacity-80">/ 10</span>
                </div>
                <p className="mt-1.5 text-xs font-medium text-umber-600">
                  Overall Rating
                </p>
              </div>
            </div>

            {/* Visit metadata */}
            <dl className="grid grid-cols-1 gap-4 rounded-md border border-atlas-border bg-atlas-paper px-4 py-3.5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-umber-600">
                  Date of visit
                </dt>
                <dd className="mt-0.5 font-semibold text-umber-900">
                  {formattedDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-umber-600">
                  Venue website
                </dt>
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
            <section aria-labelledby="criteria-scores-heading">
              <h2
                id="criteria-scores-heading"
                className="font-display text-lg font-semibold text-umber-900"
              >
                Criteria Scores
              </h2>

              <div className="mt-3">
                <CriteriaScoreBars
                  criteriaScores={venue.review.criteriaScores}
                  countyAverages={countyAverages}
                  variant="page"
                />
              </div>
            </section>

            {/* Reviewers' verbatim writtenReview */}
            <section aria-labelledby="reviewers-verdict-heading">
              <h2
                id="reviewers-verdict-heading"
                className="font-display text-lg font-semibold text-umber-900"
              >
                Kevin and Roger’s Verdict
              </h2>

              {venue.review.reviewParagraphs.length > 0 ? (
                <div className="mt-3 space-y-4 text-base leading-relaxed text-umber-800">
                  {venue.review.reviewParagraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-base italic text-umber-600">
                  No written verdict recorded for this visit.
                </p>
              )}
            </section>
          </div>
        </article>

        {previousVenue || nextVenue ? (
          <nav
            aria-label="Adjacent ranked Venues"
            className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {previousVenue ? (
              <Link
                href={`/reviews/${previousVenue.slug}`}
                className="group flex flex-col rounded-lg border border-atlas-border bg-atlas-surface px-4 py-3 text-left shadow-sm transition-[scale,border-color,background-color] duration-150 ease-out hover:border-brass-500/75 hover:bg-atlas-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 active:scale-[0.98]"
              >
                <span className="text-xs font-semibold text-umber-600">
                  <span aria-hidden="true">← </span>
                  Previous · Rank #{previousVenue.rank}
                </span>
                <span className="mt-0.5 font-display text-base font-semibold text-umber-900 group-hover:text-enamel-900">
                  {previousVenue.name}
                </span>
              </Link>
            ) : (
              <div className="hidden sm:block" aria-hidden="true" />
            )}

            {nextVenue ? (
              <Link
                href={`/reviews/${nextVenue.slug}`}
                className="group flex flex-col rounded-lg border border-atlas-border bg-atlas-surface px-4 py-3 text-left shadow-sm transition-[scale,border-color,background-color] duration-150 ease-out hover:border-brass-500/75 hover:bg-atlas-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 active:scale-[0.98] sm:text-right"
              >
                <span className="text-xs font-semibold text-umber-600">
                  Next · Rank #{nextVenue.rank}
                  <span aria-hidden="true"> →</span>
                </span>
                <span className="mt-0.5 font-display text-base font-semibold text-umber-900 group-hover:text-enamel-900">
                  {nextVenue.name}
                </span>
              </Link>
            ) : null}
          </nav>
        ) : null}

        <div className="mt-8 flex justify-center">
          <Link
            href={atlasVenueHref}
            className="inline-flex items-center gap-2 rounded-md border border-brass-500/70 bg-enamel-900 px-5 py-2.5 text-sm font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 focus-visible:ring-offset-2 focus-visible:ring-offset-atlas-paper active:scale-[0.96]"
          >
            <span aria-hidden="true">←</span>
            <span>Return to the Buckinghamshire touring atlas</span>
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
