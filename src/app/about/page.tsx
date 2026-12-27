import type { Metadata } from 'next';
import Link from 'next/link';
import { LedgerReadership } from '@/components/LedgerReadership';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { getLedgerReadership } from '@/data/analytics-gateway';
import { getVenues } from '@/data/sheets-gateway';
import { CRITERIA_ITEMS } from '@/domain/review-format';
import type { CriteriaKey } from '@/domain/types';

// Must be a static literal for Next.js route segment config (aligned with ANALYTICS_REVALIDATE_SECONDS).
export const revalidate = 1800;

export const metadata: Metadata = {
  title: 'Society Charter — Bangers and Mash',
  description:
    'A tradition to be preserved. Meet Kevin and Roger, read the Buckinghamshire touring remit, and see how Fare, Service, Parking, and Ambience are scored.',
  openGraph: {
    title: 'Society Charter — Bangers and Mash',
    description:
      'A tradition to be preserved. Meet Kevin and Roger, read the Buckinghamshire touring remit, and see how Fare, Service, Parking, and Ambience are scored.',
    type: 'website',
    url: '/about',
    siteName: 'Bangers and Mash',
  },
};

const CRITERIA_DESCRIPTIONS: Record<CriteriaKey, string> = {
  fare: 'The heart of the enterprise. Sausages with proper seasoning and crisp snap, mash whipped smooth with real butter rather than water or haste, and gravy of sufficient depth and body to unite the plate.',
  service:
    'The welcome at the bar, the promptness of the kitchen, and whether a midday plate of bangers and mash is treated with the quiet respect a classic British staple deserves.',
  parking:
    'Practical touring logistics across the shires: whether a motorist arriving down a Chilterns lane can park sensibly without mountaineering a verge, deciphering a hostile meter, or abandoning the car three streets away.',
  ambience:
    'The character of the room — lighting, warmth, seating comfort, and whether the Venue feels like somewhere one would gladly linger over a second pint once the plates are cleared.',
};

export default async function AboutPage() {
  const venuesPromise = getVenues().then((result) => result.venues);
  const readership = await getLedgerReadership(venuesPromise);

  return (
    <div className="flex min-h-screen flex-col bg-atlas-paper text-umber-800">
      <SiteHeader activePath="/about" />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <article className="overflow-hidden rounded-lg border border-atlas-border bg-atlas-surface shadow-sm">
          {/* Enamel charter banner */}
          <div className="border-b border-brass-500/60 bg-enamel-900 px-6 py-8 text-atlas-surface sm:px-8 sm:py-10">
            <p className="text-xs font-semibold text-brass-400">
              A tradition to be preserved
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">
              The Society Charter
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-enamel-100">
              The field notes, standards of inspection, and county remit of
              Kevin and Roger’s ongoing survey of bangers and mash.
            </p>
          </div>

          <div className="space-y-10 p-6 sm:p-8">
            {/* The Reviewers & Touring Remit */}
            <section aria-labelledby="reviewers-heading" className="space-y-4">
              <h2
                id="reviewers-heading"
                className="font-display text-2xl font-semibold text-umber-900"
              >
                Kevin, Roger, and the Touring Remit
              </h2>
              <p className="text-base leading-relaxed text-umber-800">
                Kevin and Roger share a modest conviction: that a properly
                executed plate of bangers and mash is one of the quiet glories
                of British dining, and a tradition to be preserved. Too often
                relegated to an afterthought on a laminated menu, the dish
                rewards care — good butcher’s sausages, unhurried mash, and
                proper onion gravy.
              </p>
              <p className="text-base leading-relaxed text-umber-800">
                Their remit is straightforward. Travelling together across{' '}
                Buckinghamshire and the surrounding counties, the Reviewers
                visit each Venue in person, order the house bangers and mash,
                and record a plain-spoken verdict in the touring ledger. No
                advance fanfare, no complimentary plates — just two hungry men
                with a notebook, a scoring sheet, and a working knowledge of
                local car parks.
              </p>
            </section>

            {/* The Four Criteria Scores */}
            <section
              aria-labelledby="criteria-charter-heading"
              className="border-t border-atlas-border pt-8"
            >
              <h2
                id="criteria-charter-heading"
                className="font-display text-2xl font-semibold text-umber-900"
              >
                How Venues Are Judged: The Four Criteria Scores
              </h2>
              <p className="mt-2 text-base leading-relaxed text-umber-600">
                Every Review awards four individual Criteria Scores out of 10.
                On the Touring Atlas, visitors can switch the map plaques to any
                criterion to inspect the county through that exact lens.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {CRITERIA_ITEMS.map(({ key, label }) => (
                  <div
                    key={key}
                    className="rounded-md border border-atlas-border bg-atlas-paper/75 p-4"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-umber-900">
                        {label}
                      </h3>
                      <span className="tabular-nums text-xs font-semibold text-enamel-700">
                        Out of 10
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-umber-800">
                      {CRITERIA_DESCRIPTIONS[key]}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Overall Rating, Competition Ranking & Verbatim Ledger */}
            <section
              aria-labelledby="ranking-heading"
              className="border-t border-atlas-border pt-8 space-y-4"
            >
              <h2
                id="ranking-heading"
                className="font-display text-2xl font-semibold text-umber-900"
              >
                Overall Rating, Rank, and the Verbatim Ledger
              </h2>
              <p className="text-base leading-relaxed text-umber-800">
                Alongside the four Criteria Scores, each Venue receives a
                headline Overall Rating out of 10. Standings in the Touring
                Index follow standard competition ranking: Venues tied on
                Overall Rating share the same Rank, with the following place
                adjusted accordingly (for example, #1, #2, #2, #4).
              </p>
              <p className="text-base leading-relaxed text-umber-800">
                Every written verdict published on this site is preserved
                verbatim from Kevin and Roger’s touring ledger. Where a Venue
                has no photograph on file, an enamel sign plaque stands in its
                place; where a single criterion went unrecorded on the day, it
                is marked honestly with a dash rather than invented after the
                fact.
              </p>
            </section>

            {readership ? <LedgerReadership readership={readership} /> : null}
          </div>
        </article>

        <div className="mt-8 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md border border-brass-500/70 bg-enamel-900 px-5 py-2.5 text-sm font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 focus-visible:ring-offset-2 focus-visible:ring-offset-atlas-paper active:scale-[0.96]"
          >
            <span aria-hidden="true">←</span>
            <span>Explore the Buckinghamshire touring atlas</span>
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
