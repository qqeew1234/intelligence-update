"use client";

import Link from "next/link";
import { Cpu, Monitor, Moon, Radio, Sparkles, Sun } from "lucide-react";
import { RelativeTime } from "./FeedTime";
import { Button, cn, segmentClass } from "./ui";
import { getDomainRoutePrefix } from "@/lib/vendors";
import type { Domain } from "@/lib/types";
import type { PollStatus } from "@/hooks/useFeedPolling";

export type ThemePreference = "system" | "light" | "dark";

interface FeedHeaderProps {
  domain: Domain;
  initialVendor?: string;
  sourcesCount: number;
  sourcesOpen: boolean;
  theme: ThemePreference;
  onOpenSources: () => void;
  onSelectTheme: (next: ThemePreference) => void;
  lastSyncedAt: string | null;
  pollStatus?: PollStatus;
  visibleCount: number;
  filteredCount: number;
  activeTotal: number;
}

const THEME_OPTIONS = [
  { id: "system", label: "Auto", icon: Monitor },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
] as const;

export function FeedHeader({
  domain,
  initialVendor,
  sourcesCount,
  sourcesOpen,
  theme,
  onOpenSources,
  onSelectTheme,
  lastSyncedAt,
  pollStatus = "fresh",
  visibleCount,
  filteredCount,
  activeTotal,
}: FeedHeaderProps) {
  return (
    <header className="mx-auto max-w-feed px-4 pb-3 pt-4 sm:pt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/pulse.svg?v=6"
            alt="Pulse"
            width={32}
            height={32}
            className="h-8 w-8 shrink-0"
          />
          {initialVendor ? (
            <Link
              href={getDomainRoutePrefix(domain)}
              translate="no"
              className="text-xl font-bold tracking-tight text-ink sm:text-2xl"
            >
              Pulse
            </Link>
          ) : (
            <h1
              translate="no"
              className="text-xl font-bold tracking-tight text-ink sm:text-2xl"
            >
              Pulse
            </h1>
          )}

          <nav
            aria-label="Feed domain"
            className="inset-panel inline-flex items-center rounded-md p-0.5"
          >
            <Link
              href="/ai"
              translate="no"
              aria-current={domain === "ai" ? "page" : undefined}
              className={segmentClass(domain === "ai")}
            >
              <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
              <span>AI</span>
            </Link>
            <Link
              href="/compute"
              translate="no"
              aria-current={domain === "hardware" ? "page" : undefined}
              className={segmentClass(domain === "hardware")}
            >
              <Cpu aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Compute</span>
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={onOpenSources}
            aria-haspopup="dialog"
            aria-expanded={sourcesOpen}
          >
            <Radio aria-hidden="true" className="h-3.5 w-3.5 text-success" />
            <span>
              Sources (<span translate="no">{sourcesCount}</span>)
            </span>
          </Button>

          <div
            role="group"
            aria-label="Theme mode"
            className="inset-panel inline-flex items-center rounded-md p-0.5"
          >
            {THEME_OPTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTheme(id)}
                aria-pressed={theme === id}
                title={`Theme: ${label}`}
                className={segmentClass(theme === id)}
              >
                <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-ink-subtle">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Last checked:{" "}
            <RelativeTime
              iso={lastSyncedAt}
              className="font-medium text-ink-muted"
            />
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                "h-1.5 w-1.5 rounded-sm",
                pollStatus === "error"
                  ? "bg-danger"
                  : pollStatus === "refreshing"
                    ? "bg-tone-caution-fg"
                    : "bg-success"
              )}
            />
            <span>
              {pollStatus === "error"
                ? "Refresh failed · showing last loaded updates"
                : pollStatus === "refreshing"
                  ? "Refreshing…"
                  : "Auto-sync 30m · Auto-refresh 5m"}
            </span>
          </span>
        </div>
        <span>
          Showing{" "}
          <strong translate="no" className="font-semibold text-ink">
            {visibleCount}
          </strong>{" "}
          of{" "}
          <span translate="no" className="font-medium text-ink-muted">
            {filteredCount}
          </span>
          {filteredCount !== activeTotal ? (
            <span translate="no" className="text-ink-subtle">
              {" "}
              ({activeTotal} in feed)
            </span>
          ) : null}
        </span>
      </div>
    </header>
  );
}
