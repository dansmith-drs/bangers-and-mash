import Link from 'next/link';

export const REPOSITORY_URL =
  'https://github.com/dansmith-drs/bangers-and-mash';

export interface SiteFooterProps {
  variant?: 'default' | 'compact';
  as?: 'footer' | 'div';
}

function GitHubMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 fill-current"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

export function SiteFooter({
  variant = 'default',
  as = 'footer',
}: SiteFooterProps) {
  const year = new Date().getFullYear();
  const Wrapper = as;

  if (variant === 'compact') {
    return (
      <Wrapper className="flex shrink-0 items-center justify-between gap-3 border-t border-atlas-border bg-atlas-paper px-3.5 py-2 text-xs text-umber-600">
        <span className="truncate">
          <span className="font-semibold text-umber-800">Dan Smith</span>{' '}
          &copy; {year}
        </span>

        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/about"
            className="font-medium text-enamel-800 underline decoration-enamel-800/35 underline-offset-2 transition-colors duration-150 hover:text-enamel-950 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
          >
            Charter
          </Link>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Bangers and Mash source code on GitHub"
            className="inline-flex items-center gap-1 font-medium text-umber-800 transition-colors duration-150 hover:text-enamel-900 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
          >
            <GitHubMark />
            <span>GitHub</span>
          </a>
        </div>
      </Wrapper>
    );
  }

  return (
    <Wrapper className="border-t border-atlas-border bg-atlas-surface text-umber-600">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-sm font-semibold text-umber-900">
            Bangers and Mash
          </p>
          <p className="mt-0.5 text-umber-600">
            A tradition to be preserved · Buckinghamshire and the surrounding
            counties
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            href="/"
            className="font-medium text-enamel-800 underline decoration-enamel-800/35 underline-offset-2 transition-colors duration-150 hover:text-enamel-950 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
          >
            Touring Atlas
          </Link>
          <Link
            href="/about"
            className="font-medium text-enamel-800 underline decoration-enamel-800/35 underline-offset-2 transition-colors duration-150 hover:text-enamel-950 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
          >
            Society Charter
          </Link>
          <span aria-hidden="true" className="text-atlas-border">
            |
          </span>
          <span>
            <span className="font-semibold text-umber-800">Dan Smith</span>{' '}
            &copy; {year}
          </span>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Bangers and Mash source code on GitHub"
            className="inline-flex items-center gap-1.5 font-medium text-umber-800 transition-colors duration-150 hover:text-enamel-900 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500"
          >
            <GitHubMark />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </Wrapper>
  );
}
