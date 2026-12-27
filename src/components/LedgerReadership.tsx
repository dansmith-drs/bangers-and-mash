import Link from 'next/link';
import {
  formatScore,
  getPlaqueTierClasses,
} from '@/components/atlas/rating-tier';
import type { LedgerReadership as LedgerReadershipData } from '@/data/analytics-gateway';

const NUMBER_FORMATTER = new Intl.NumberFormat('en-GB');

function formatCount(value: number): string {
  return NUMBER_FORMATTER.format(value);
}

function formatViewsLabel(views: number): string {
  return `${formatCount(views)} ${views === 1 ? 'view' : 'views'}`;
}

function formatSharePercent(sharePercent: number): string {
  return Number.isInteger(sharePercent)
    ? `${sharePercent}%`
    : `${sharePercent.toFixed(1)}%`;
}

export interface LedgerReadershipProps {
  readership: LedgerReadershipData;
}

export function LedgerReadership({ readership }: LedgerReadershipProps) {
  const {
    windowDays,
    totalVisitors,
    totalPageViews,
    totalCountries,
    topReviews,
    topCountries,
    elsewhere,
  } = readership;

  return (
    <section
      aria-labelledby="ledger-readership-heading"
      className="border-t border-atlas-border pt-8 space-y-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="ledger-readership-heading"
          className="font-display text-2xl font-semibold text-umber-900"
        >
          Ledger Readership
        </h2>
        <span className="inline-flex items-center rounded-full border border-atlas-border bg-atlas-paper px-2.5 py-0.5 text-xs font-semibold text-enamel-800">
          Last {windowDays} days
        </span>
      </div>

      <p className="text-sm leading-relaxed text-umber-600">
        Cookie-free readership figures from the touring ledger over the rolling{' '}
        {windowDays}-day window.
      </p>

      {/* 30-day summary strip */}
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-md border border-atlas-border bg-atlas-paper/75 px-4 py-3">
          <dt className="text-xs font-medium text-umber-600">Visitors</dt>
          <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-umber-900">
            {formatCount(totalVisitors)}
          </dd>
        </div>
        <div className="rounded-md border border-atlas-border bg-atlas-paper/75 px-4 py-3">
          <dt className="text-xs font-medium text-umber-600">Page views</dt>
          <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-umber-900">
            {formatCount(totalPageViews)}
          </dd>
        </div>
        <div className="rounded-md border border-atlas-border bg-atlas-paper/75 px-4 py-3">
          <dt className="text-xs font-medium text-umber-600">
            Countries reached
          </dt>
          <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-umber-900">
            {formatCount(totalCountries)}
          </dd>
        </div>
      </dl>

      {/* Most-Read Reviews */}
      {topReviews.length > 0 ? (
        <div className="space-y-3">
          <h3
            id="most-read-reviews-heading"
            className="font-display text-lg font-semibold text-umber-900"
          >
            Most-Read Reviews
          </h3>
          <ol
            aria-labelledby="most-read-reviews-heading"
            className="divide-y divide-atlas-border/80 rounded-md border border-atlas-border bg-atlas-paper/75"
          >
            {topReviews.map(({ venue, views }) => {
              const formattedRating = formatScore(venue.review.overallRating);
              const plaqueClasses = getPlaqueTierClasses(
                venue.review.overallRating
              );

              return (
                <li key={venue.slug}>
                  <Link
                    href={`/reviews/${venue.slug}`}
                    className="group flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-atlas-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brass-500"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-label={`Overall rating ${formattedRating} out of 10`}
                        className={`inline-flex shrink-0 items-center justify-center rounded border px-2 py-0.5 text-xs font-bold tabular-nums ${plaqueClasses}`}
                      >
                        {formattedRating}
                      </span>
                      <div className="min-w-0">
                        <span className="block font-display text-base font-semibold text-umber-900 group-hover:text-enamel-800 group-hover:underline">
                          {venue.name}
                        </span>
                        {venue.subHeading ? (
                          <span className="block text-xs text-umber-600">
                            {venue.subHeading}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-umber-700">
                      {formatViewsLabel(views)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {/* Where Readers Visit From */}
      {topCountries.length > 0 ? (
        <div className="space-y-3">
          <h3
            id="readership-countries-heading"
            className="font-display text-lg font-semibold text-umber-900"
          >
            Where Readers Visit From
          </h3>
          <ol
            aria-labelledby="readership-countries-heading"
            className="divide-y divide-atlas-border/80 rounded-md border border-atlas-border bg-atlas-paper/75 px-4 py-1"
          >
            {topCountries.map((country) => (
              <li key={country.code} className="py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 text-sm font-medium text-umber-800">
                    {country.name}
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-umber-700">
                    {formatCount(country.visitors)}{' '}
                    <span className="font-normal text-umber-600">
                      ({formatSharePercent(country.sharePercent)})
                    </span>
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-umber-200/75"
                >
                  <div
                    style={{ width: `${country.sharePercent}%` }}
                    className="h-full rounded-full bg-enamel-700"
                  />
                </div>
              </li>
            ))}

            {elsewhere ? (
              <li className="py-3">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 text-sm font-medium text-umber-600">
                    Elsewhere ({elsewhere.countryCount}{' '}
                    {elsewhere.countryCount === 1
                      ? 'other country'
                      : 'other countries'}
                    )
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-umber-600">
                    {formatCount(elsewhere.visitors)}{' '}
                    <span className="font-normal">
                      ({formatSharePercent(elsewhere.sharePercent)})
                    </span>
                  </span>
                </div>
                <div
                  aria-hidden="true"
                  className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-umber-200/75"
                >
                  <div
                    style={{ width: `${elsewhere.sharePercent}%` }}
                    className="h-full rounded-full bg-umber-500"
                  />
                </div>
              </li>
            ) : null}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
