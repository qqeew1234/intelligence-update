"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { SourceConfig, SourceType, SyncSourceReport } from "@/lib/types";
import { Badge, IconButton, SectionLabel } from "./ui";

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-overlay p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sources-title"
        tabIndex={-1}
        className="surface-modal max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-t-lg p-5 outline-none sm:rounded-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h3
              id="sources-title"
              className="text-base font-semibold text-ink"
            >
              Monitored Sources (<span translate="no">{sources.length}</span>)
            </h3>
            <p className="mt-0.5 text-xs text-ink-subtle">
              {syncLogs.length > 0
                ? `Latest sync: ${okSourceCount}/${sources.length} healthy`
                : "No sync runs recorded yet."}
            </p>
          </div>
          <IconButton onClick={onClose} aria-label="Close">
            <X aria-hidden="true" className="h-4 w-4" />
          </IconButton>
        </div>

        {[
          { title: `Official Sources (${officialSources.length})`, items: officialSources },
          { title: `Signal Sources (${rumorSources.length})`, items: rumorSources },
        ].map((group) => (
          <div key={group.title} className="mt-4">
            <SectionLabel>{group.title}</SectionLabel>
            <div className="mt-1 divide-y divide-line">
              {group.items.map((src) => {
                const report = logBySourceId.get(src.id);
                return (
                  <div key={src.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span translate="no" className="text-xs font-semibold text-ink">
                          {src.name}
                        </span>
                        <Badge tone="neutral">
                          <span translate="no">{src.vendor}</span>
                        </Badge>
                        <Badge tone="info">{SOURCE_TYPE_LABELS[src.type]}</Badge>
                      </div>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 flex min-h-10 items-center text-[11px] text-ink-subtle transition-colors hover:text-tone-info-fg sm:min-h-8"
                      >
                        <span className="truncate">{src.url}</span>
                      </a>
                      {report?.error ? (
                        <p className="mt-1 text-[11px] text-danger">{report.error}</p>
                      ) : null}
                    </div>

                    <div className="shrink-0 text-right">
                      {report ? (
                        <Badge tone={report.status === "ok" ? "positive" : "negative"}>
                          {report.status === "ok"
                            ? `OK (${report.fetchedCount})`
                            : "Error"}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Pending</Badge>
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
