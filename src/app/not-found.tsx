import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-atlas-paper text-umber-800">
      <header className="border-b-4 border-brass-500 bg-enamel-900 text-atlas-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="font-display text-lg font-semibold text-atlas-surface transition-colors duration-150 hover:text-brass-200 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400"
          >
            Bangers and Mash
          </Link>
          <p className="text-xs text-brass-400">A tradition to be preserved</p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <div className="w-full rounded-lg border border-atlas-border bg-atlas-surface p-8 shadow-sm sm:p-10">
          <p className="inline-flex items-center rounded border border-brass-500/70 bg-enamel-900 px-3 py-1 tabular-nums text-xs font-semibold text-brass-200">
            404 · Off the touring map
          </p>

          <h1 className="mt-4 font-display text-3xl font-semibold text-umber-900 sm:text-4xl">
            No bangers recorded down this lane
          </h1>

          <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-umber-600">
            Kevin and Roger have inspected many a Chilterns taproom, yet this
            particular address does not appear in the touring record. Perhaps
            the venue changed its name, or the signpost pointed the wrong way.
          </p>

          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-md border border-brass-500/70 bg-enamel-900 px-5 py-2.5 text-sm font-semibold text-atlas-surface transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 focus-visible:ring-offset-2 focus-visible:ring-offset-atlas-surface active:scale-[0.96]"
            >
              <span aria-hidden="true">←</span>
              <span>Return to the touring atlas</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
