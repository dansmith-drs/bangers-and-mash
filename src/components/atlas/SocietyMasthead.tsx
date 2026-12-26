'use client';

import { motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';

function prefersReducedMotionSync(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function SocietyMasthead() {
  const reducedMotionPreference = useReducedMotion();
  const prefersReducedMotion =
    reducedMotionPreference ?? prefersReducedMotionSync();

  const initialChunk = prefersReducedMotion
    ? { opacity: 0 }
    : { opacity: 0, y: 12, filter: 'blur(4px)' };

  const visibleChunk = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 1, y: 0, filter: 'blur(0px)' };

  const makeTransition = (index: number) => ({
    duration: 0.3,
    ease: 'easeOut' as const,
    delay: prefersReducedMotion ? 0 : index * 0.1,
  });

  return (
    <header className="border-b-4 border-brass-500 bg-enamel-900 px-4 py-3 text-atlas-surface md:px-5 md:py-4">
      <motion.p
        initial={initialChunk}
        animate={visibleChunk}
        transition={makeTransition(0)}
        className="text-xs font-medium text-brass-400"
      >
        A tradition to be preserved
      </motion.p>

      <motion.h1
        initial={initialChunk}
        animate={visibleChunk}
        transition={makeTransition(1)}
        className="mt-0.5 font-display text-xl font-semibold tracking-tight md:text-2xl"
      >
        Bangers and Mash
      </motion.h1>

      <motion.p
        initial={initialChunk}
        animate={visibleChunk}
        transition={makeTransition(2)}
        className="mt-1 hidden text-sm leading-snug text-enamel-100 md:block"
      >
        Kevin and Roger’s county touring atlas of Buckinghamshire and the
        surrounding counties.
      </motion.p>

      <nav
        aria-label="Primary navigation"
        className="mt-2.5 flex items-center gap-1.5"
      >
        <Link
          href="/"
          aria-current="page"
          className="inline-flex items-center rounded border border-brass-500 bg-enamel-800 px-2.5 py-1 text-xs font-semibold text-brass-200 transition-[scale,background-color] duration-150 ease-out hover:bg-enamel-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 active:scale-[0.96]"
        >
          Touring Atlas
        </Link>
        <Link
          href="/about"
          className="inline-flex items-center rounded border border-brass-500/40 bg-enamel-950/60 px-2.5 py-1 text-xs font-semibold text-atlas-surface transition-[scale,background-color,border-color] duration-150 ease-out hover:border-brass-500/75 hover:bg-enamel-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-400 active:scale-[0.96]"
        >
          Society Charter
        </Link>
      </nav>
    </header>
  );
}
