'use client';

import { motion, useReducedMotion } from 'motion/react';
import { PrimaryNav } from '@/components/SiteHeader';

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

      <PrimaryNav activePath="/" size="compact" className="mt-2.5" />
    </header>
  );
}
