import Link from 'next/link';

export type PrimaryNavPath = '/' | '/about';

const PRIMARY_NAV_ITEMS: ReadonlyArray<{
  href: PrimaryNavPath;
  label: string;
}> = [
  { href: '/', label: 'Touring Atlas' },
  { href: '/about', label: 'Society Charter' },
];

export interface PrimaryNavProps {
  activePath?: PrimaryNavPath;
  size?: 'default' | 'compact';
  className?: string;
}

export function PrimaryNav({
  activePath,
  size = 'default',
  className = '',
}: PrimaryNavProps) {
  const sizeClasses =
    size === 'compact'
      ? 'rounded px-2.5 py-1 text-xs'
      : 'rounded-md px-3 py-1.5 text-sm';

  return (
    <nav
      aria-label="Primary navigation"
      className={`flex items-center gap-1.5 ${className}`.trim()}
    >
      {PRIMARY_NAV_ITEMS.map(({ href, label }) => {
        const isCurrent = activePath === href;

        return (
          <Link
            key={href}
            href={href}
            aria-current={isCurrent ? 'page' : undefined}
            className={`inline-flex items-center border font-semibold transition-[scale,background-color,color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 active:scale-[0.96] ${sizeClasses} ${
              isCurrent
                ? 'border-brass-500 bg-enamel-800 text-brass-200 hover:bg-enamel-700'
                : 'border-brass-500/40 bg-enamel-950/60 text-atlas-surface hover:border-brass-500/75 hover:bg-enamel-800'
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export interface SiteHeaderProps {
  activePath?: PrimaryNavPath;
}

export function SiteHeader({ activePath }: SiteHeaderProps) {
  return (
    <header className="border-b-4 border-brass-500 bg-enamel-900 text-atlas-surface">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 gap-y-2.5 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="group min-w-0 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400"
        >
          <span className="block font-display text-lg font-semibold leading-tight text-atlas-surface transition-colors duration-150 group-hover:text-brass-200">
            Bangers and Mash
          </span>
          <span className="block text-xs text-brass-400">
            A tradition to be preserved
          </span>
        </Link>

        <PrimaryNav activePath={activePath} />
      </div>
    </header>
  );
}
