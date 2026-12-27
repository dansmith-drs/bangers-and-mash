'use client';

import { motion, useReducedMotion } from 'motion/react';
import {
  formatScore,
  getRatingTier,
  getScoreBarTierClasses,
} from '@/components/atlas/rating-tier';
import { CRITERIA_ITEMS } from '@/domain/review-format';
import type { CriteriaScores } from '@/domain/types';

export interface CriteriaScoreBarsProps {
  criteriaScores: CriteriaScores;
  countyAverages: CriteriaScores;
  variant?: 'sheet' | 'page';
}

function toScorePercent(score: number | null): number {
  if (score === null) {
    return 0;
  }
  return Math.max(0, Math.min(100, (score / 10) * 100));
}

function buildCriteriaAriaLabel(
  label: string,
  score: number | null,
  average: number | null
): string {
  const scorePart =
    score !== null
      ? `${label} score ${formatScore(score)} out of 10`
      : `${label} score not recorded`;

  if (average === null) {
    return scorePart;
  }

  return `${scorePart}, county average ${formatScore(average)}`;
}

export function CriteriaScoreBars({
  criteriaScores,
  countyAverages,
  variant = 'sheet',
}: CriteriaScoreBarsProps) {
  const prefersReducedMotion = useReducedMotion();
  const hasAnyBenchmark = CRITERIA_ITEMS.some(
    ({ key }) => countyAverages[key] !== null
  );

  const isPage = variant === 'page';

  return (
    <div>
      <dl
        className={`divide-y divide-atlas-border/80 rounded-md border border-atlas-border bg-atlas-paper/75 ${
          isPage ? 'px-4 py-1' : 'px-3.5 py-0.5'
        }`}
      >
        {CRITERIA_ITEMS.map(({ key, label }) => {
          const score = criteriaScores[key];
          const average = countyAverages[key];
          const formatted = formatScore(score);
          const formattedAverage = formatScore(average);
          const percent = toScorePercent(score);
          const averagePercent = toScorePercent(average);
          const tier = score !== null ? getRatingTier(score) : 'unrecorded';
          const fillClass =
            score !== null ? getScoreBarTierClasses(score) : 'bg-transparent';

          return (
            <div key={key} className={isPage ? 'py-3' : 'py-2.5'}>
              <div className="flex items-baseline justify-between gap-2">
                <dt
                  className={
                    isPage
                      ? 'text-sm font-medium text-umber-700'
                      : 'text-xs font-medium text-umber-700'
                  }
                >
                  {label}
                </dt>
                <dd
                  className={`tabular-nums font-bold ${
                    isPage ? 'text-base' : 'text-sm'
                  } ${score !== null ? 'text-umber-900' : 'text-umber-500'}`}
                  aria-label={buildCriteriaAriaLabel(label, score, average)}
                >
                  {formatted}
                </dd>
              </div>

              <div
                aria-hidden="true"
                className="relative mt-1.5 h-2 w-full rounded-full bg-umber-200/75"
              >
                <div className="h-full w-full overflow-hidden rounded-full">
                  <motion.div
                    data-criteria-bar={key}
                    data-tier={tier}
                    initial={false}
                    animate={{ width: `${percent}%` }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.3, ease: 'easeOut' }
                    }
                    className={`h-full rounded-full ${fillClass}`}
                  />
                </div>

                {average !== null ? (
                  <span
                    data-benchmark-tick={key}
                    data-average={formattedAverage}
                    style={{ left: `${averagePercent}%` }}
                    className="pointer-events-none absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full bg-umber-900/75"
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </dl>

      {hasAnyBenchmark ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-umber-600">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-0.5 rounded-full bg-umber-900/75"
          />
          <span>Tick marks county average</span>
        </p>
      ) : null}
    </div>
  );
}
