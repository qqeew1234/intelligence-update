"use client";

import Link from "next/link";
import { Cpu, Monitor, Moon, Radio, Sparkles, Sun } from "lucide-react";
import { RelativeTime } from "./FeedTime";
import type { Domain } from "@/lib/types";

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
  visibleCount: number;
  filteredCount: number;
  activeTotal: number;
}

export function FeedHeader({
  domain,
  initialVendor,
  sourcesCount,
  sourcesOpen,
  theme,
  onOpenSources,
  onSelectTheme,
  lastSyncedAt,
  visibleCount,
  filteredCount,
  activeTotal,
}: FeedHeaderProps) {
  return (
    <header className="mx-auto max-w-4xl px-4 pt-6 pb-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src="/pulse.svg?v=6"
              alt="Pulse"
              width={36}
              height={36}
              className="h-8 w-8 shrink-0 rounded-lg shadow-xs sm:h-9 sm:w-9"
            />
            {initialVendor ? (
              <Link
                href={domain === "hardware" ? "/compute" : "/ai"}
                translate="no"
                className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 sm:text-2xl"
              >
                Pulse
              </Link>
            ) : (
              <h1
                translate="no"
                className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 sm:text-2xl"
              >
                Pulse
              </h1>
            )}
            <nav
              aria-label="Feed domain"
              className="inset-panel inline-flex items-center rounded-xl p-1"
            >
              <Link
                href="/ai"
                translate="no"
                aria-current={domain === "ai" ? "page" : undefined}
                className={`inline-flex min-h-[44px] sm:min-h-[30px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  domain === "ai"
                    ? "bg-white text-neutral-900 shadow-xs dark:bg-white/[0.14] dark:text-white"
                    : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>AI</span>
              </Link>
              <Link
                href="/compute"
                translate="no"
                aria-current={domain === "hardware" ? "page" : undefined}
                className={`inline-flex min-h-[44px] sm:min-h-[30px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  domain === "hardware"
                    ? "bg-white text-neutral-900 shadow-xs dark:bg-white/[0.14] dark:text-white"
                    : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compute</span>
              </Link>
            </nav>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSources}
            aria-haspopup="dialog"
            aria-expanded={sourcesOpen}
            className="surface-card inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-neutral-700 transition hover:bg-white/90 dark:text-neutral-200 dark:hover:bg-white/[0.12]"
          >
            <Radio
              aria-hidden="true"
              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
            />
            <span>Sources ({sourcesCount})</span>
          </button>

          <div
            role="group"
            aria-label="Theme mode"
            className="inset-panel inline-flex items-center rounded-xl p-1"
          >
            {(
              [
                { id: "system", label: "Auto", icon: Monitor },
                { id: "light", label: "Light", icon: Sun },
                { id: "dark", label: "Dark", icon: Moon },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectTheme(id)}
                  aria-pressed={active}
                  title={`Theme: ${label}`}
                  className={`inline-flex min-h-[44px] sm:min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-white text-neutral-900 shadow-xs dark:bg-white/[0.14] dark:text-white"
                      : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Compact Meta Row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Last checked:{" "}
            <RelativeTime
              iso={lastSyncedAt}
              className="font-medium text-neutral-800 dark:text-neutral-200"
            />
          </span>
          <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-500"
            />
            <span>Auto-sync every 30m · Auto-refresh every 5m</span>
          </span>
        </div>
        <span aria-live="polite" aria-atomic="true">
          Showing{" "}
          <strong translate="no" className="font-semibold text-neutral-900 dark:text-neutral-100">
            {visibleCount}
          </strong>{" "}
          of{" "}
          <span translate="no" className="font-medium text-neutral-700 dark:text-neutral-300">
            {filteredCount}
          </span>{" "}matching
          {filteredCount !== activeTotal && (
            <span translate="no" className="text-neutral-600 dark:text-neutral-400">
              {" "}({activeTotal} in feed)
            </span>
          )}
        </span>
      </div>
    </header>
  );
}
