import { getVenues } from '@/data/sheets-gateway';
import type { Venue } from '@/domain/types';

export const revalidate = 300;

function formatScore(score: number | null): string {
  if (score === null) {
    return '—';
  }
  return Number.isInteger(score) ? score.toFixed(1) : String(score);
}

function ratingPlaqueClasses(rating: number): string {
  if (rating >= 8.5) {
    return 'bg-brass-500 text-umber-900 border-brass-600';
  }
  if (rating >= 7.0) {
    return 'bg-enamel-800 text-atlas-surface border-enamel-950';
  }
  return 'bg-umber-600 text-atlas-surface border-umber-900';
}

function VenueRow({ venue }: { venue: Venue }) {
  const { review } = venue;

  return (
    <li className="rounded-lg border border-atlas-border bg-atlas-surface p-5 shadow-xs transition-colors duration-150 hover:border-enamel-600">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5">
            <span className="tabular-nums text-sm font-semibold text-enamel-700">
              #{venue.rank}
            </span>
            <h2 className="truncate text-xl font-semibold text-umber-900">
              {venue.name}
            </h2>
          </div>
          {venue.subHeading ? (
            <p className="mt-0.5 text-sm text-umber-600">{venue.subHeading}</p>
          ) : null}
        </div>

        <div
          className={`shrink-0 rounded-md border px-3 py-1.5 text-center tabular-nums ${ratingPlaqueClasses(
            review.overallRating
          )}`}
          aria-label={`Overall rating ${formatScore(review.overallRating)} out of 10`}
        >
          <span className="text-lg font-bold leading-none">
            {formatScore(review.overallRating)}
          </span>
          <span className="ml-0.5 text-xs opacity-80">/10</span>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-atlas-border pt-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-umber-600">Fare</dt>
          <dd className="tabular-nums font-semibold text-umber-900">
            {formatScore(review.criteriaScores.fare)}
          </dd>
        </div>
        <div>
          <dt className="text-umber-600">Service</dt>
          <dd className="tabular-nums font-semibold text-umber-900">
            {formatScore(review.criteriaScores.service)}
          </dd>
        </div>
        <div>
          <dt className="text-umber-600">Parking</dt>
          <dd className="tabular-nums font-semibold text-umber-900">
            {formatScore(review.criteriaScores.parking)}
          </dd>
        </div>
        <div>
          <dt className="text-umber-600">Ambience</dt>
          <dd className="tabular-nums font-semibold text-umber-900">
            {formatScore(review.criteriaScores.ambience)}
          </dd>
        </div>
      </dl>

      {review.reviewParagraphs[0] ? (
        <p className="mt-3 text-sm leading-relaxed text-umber-800">
          {review.reviewParagraphs[0]}
        </p>
      ) : null}
    </li>
  );
}

export default async function HomePage() {
  const { venues, source } = await getVenues();

  return (
    <div className="min-h-screen bg-atlas-paper">
      <header className="border-b-4 border-brass-500 bg-enamel-900 text-atlas-surface">
        <div className="mx-auto max-w-4xl px-6 py-8">
          <p className="text-sm font-medium text-brass-400">
            A tradition to be preserved
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
            Bangers and Mash
          </h1>
          <p className="mt-2 max-w-2xl text-base text-enamel-100">
            Kevin and Roger’s touring record of pubs and restaurants across
            Buckinghamshire and the surrounding counties.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-medium text-umber-600">
            {venues.length} {venues.length === 1 ? 'Venue' : 'Venues'} recorded
            in order of Overall Rating
          </p>
          {source === 'fixture' ? (
            <p className="text-xs text-umber-600">
              Showing local Buckinghamshire fixture data
            </p>
          ) : null}
        </div>

        <ol aria-label="Ranked venues" className="space-y-4">
          {venues.map((venue) => (
            <VenueRow key={venue.slug} venue={venue} />
          ))}
        </ol>
      </main>
    </div>
  );
}
