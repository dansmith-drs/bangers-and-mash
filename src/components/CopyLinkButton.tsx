'use client';

import { useEffect, useRef, useState } from 'react';

export interface CopyLinkButtonProps {
  path: string;
  className?: string;
}

type CopyStatus = 'idle' | 'copied' | 'error';

const RESET_DELAY_MS = 2200;

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const succeeded = document.execCommand('copy');
    document.body.removeChild(textarea);
    return succeeded;
  } catch {
    return false;
  }
}

export function CopyLinkButton({ path, className = '' }: CopyLinkButtonProps) {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setStatus('idle');
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, [path]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const shareUrl =
      typeof window !== 'undefined' && window.location.origin
        ? `${window.location.origin}${path}`
        : path;

    const copied = await copyTextToClipboard(shareUrl);
    setStatus(copied ? 'copied' : 'error');

    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setStatus('idle');
      resetTimerRef.current = null;
    }, RESET_DELAY_MS);
  };

  const buttonLabel =
    status === 'copied'
      ? 'Link copied'
      : status === 'error'
        ? 'Copy failed'
        : 'Copy link';

  const statusAnnouncement =
    status === 'copied'
      ? 'Link copied to clipboard'
      : status === 'error'
        ? 'Could not copy link'
        : '';

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-semibold transition-[scale,background-color,border-color,color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-500 focus-visible:ring-offset-2 focus-visible:ring-offset-atlas-paper active:scale-[0.96] ${
          status === 'copied'
            ? 'border-enamel-700 bg-enamel-100 text-enamel-900'
            : 'border-atlas-border bg-atlas-surface text-enamel-900 hover:border-enamel-700/60 hover:bg-atlas-paper'
        } ${className}`}
      >
        {status === 'copied' ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0 text-enamel-800"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="h-4 w-4 shrink-0 text-enamel-800"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6.5 9.5a3 3 0 0 0 4.24 0l2-2a3 3 0 1 0-4.24-4.24l-1.1 1.1" />
            <path d="M9.5 6.5a3 3 0 0 0-4.24 0l-2 2a3 3 0 1 0 4.24 4.24l1.1-1.1" />
          </svg>
        )}
        <span>{buttonLabel}</span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {statusAnnouncement}
      </span>
    </>
  );
}
