"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { SourceConfig, SourceType, SyncSourceReport } from "@/lib/types";

const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  rss: "RSS",
  atom: "GitHub Atom",
  openrouter_models: "Model API",
  html_changelog: "Changelog Diff",
  hn_algolia: "HN API",
  hf_daily_papers: "HF Papers API",
};

interface SourcesModalProps {
  sources: SourceConfig[];
  officialSources: SourceConfig[];
  rumorSources: SourceConfig[];
  syncLogs: SyncSourceReport[];
  okSourceCount: number;
  logBySourceId: Map<string, SyncSourceReport>;
  onClose: () => void;
}

export function SourcesModal({
  sources,
  officialSources,
  rumorSources,
  syncLogs,
  okSourceCount,
  logBySourceId,
  onClose,
}: SourcesModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previous =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const modal = modalRef.current;
    const getFocusable = () =>
      Array.from(
        modal?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      );

    modal?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !modal?.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !modal?.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-sm dark:bg-black/65 sm:items-center sm:p-4"
      onClick={() => onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sources-title"
        tabIndex={-1}
        className="surface-modal max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl p-5 outline-none sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/[0.06] pb-3 dark:border-white/[0.08]">
          <div>
            <h3
              id="sources-title"
              className="text-base font-bold text-neutral-900 dark:text-neutral-50"
            >
              Monitored Sources ({sources.length})
            </h3>
            <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
              {syncLogs.length > 0
                ? `Latest sync: ${okSourceCount}/${sources.length} healthy`
                : "No sync runs recorded yet."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-neutral-600 hover:bg-black/[0.05] dark:text-neutral-400 dark:hover:bg-white/[0.08]"
            aria-label="Close"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {[
          { title: `Official Sources (${officialSources.length})`, items: officialSources },
          { title: `Signal Sources (${rumorSources.length})`, items: rumorSources },
        ].map((group) => (
          <div key={group.title} className="mt-4">
            <h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
              {group.title}
            </h4>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {group.items.map((src) => {
                const report = logBySourceId.get(src.id);
                return (
                  <div key={src.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          translate="no"
                          className="text-xs font-bold text-neutral-900 dark:text-neutral-100"
                        >
                          {src.name}
                        </span>
                        <span
                          translate="no"
                          className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300"
                        >
                          {src.vendor}
                        </span>
                        <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
                          {SOURCE_TYPE_LABELS[src.type]}
                        </span>
                      </div>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block truncate text-[11px] text-neutral-600 hover:text-indigo-600 dark:text-neutral-400 dark:hover:text-indigo-300"
                      >
                        {src.url}
                      </a>
                      {report?.error && (
                        <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                          {report.error}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      {report ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            report.status === "ok"
                              ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-rose-500/10 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                          }`}
                        >
                          {report.status === "ok"
                            ? `OK (${report.fetchedCount})`
                            : "Error"}
                        </span>
                      ) : (
                        <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[11px] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-400">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
