"use client";

import { RefreshCw, X } from "lucide-react";

export function UpdateBanner({ onDismiss }: { onDismiss: () => void }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 sm:bottom-6"
    >
      <div className="surface-modal flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-700 dark:bg-blue-400/20 dark:text-blue-300">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-50">
              New version available
            </p>
            <p className="truncate text-[11px] text-neutral-600 dark:text-neutral-400">
              Refresh to load the latest interface.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1.5 rounded-xl bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => onDismiss}
            aria-label="Dismiss update notice"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-neutral-600 transition hover:bg-black/[0.06] dark:text-neutral-400 dark:hover:bg-white/[0.08]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
