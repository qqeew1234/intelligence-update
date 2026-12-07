"use client";

import type { Dispatch, KeyboardEvent as ReactKeyboardEvent, SetStateAction } from "react";
import {
  Filter,
  Radar,
  Search,
  ShieldCheck,
  Star,
  Terminal,
  User,
  X,
} from "lucide-react";
import type { Audience, Domain, RumorType, Track } from "@/lib/types";

type CredibilityFilterValue = "all" | "high" | "medium_plus" | "unverified_low";

interface FilterDockProps {
  domain: Domain;
  activeTrack: Track;
  setActiveTrack: Dispatch<SetStateAction<Track>>;
  handleTrackTabKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => void;
  officialCount: number;
  rumorCount: number;
  searchQuery: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  audienceFilter: "all" | Audience;
  setAudienceFilter: Dispatch<SetStateAction<"all" | Audience>>;
  majorOnly: boolean;
  setMajorOnly: Dispatch<SetStateAction<boolean>>;
  subscribedOnly: boolean;
  setSubscribedOnly: Dispatch<SetStateAction<boolean>>;
  pinnedVendors: string[];
  includePrereleases: boolean;
  toggleIncludePrereleases: () => void;
  prereleaseCount: number;
  hiddenPrereleaseCount: number;
  credibilityFilter: CredibilityFilterValue;
  setCredibilityFilter: Dispatch<SetStateAction<CredibilityFilterValue>>;
  rumorTypeFilter: "all" | RumorType;
  setRumorTypeFilter: Dispatch<SetStateAction<"all" | RumorType>>;
  selectedVendor: string;
  setSelectedVendor: (vendor: string) => void;
  activeVendors: string[];
  togglePinVendor: (vendor: string) => void;
}

export function FilterDock(props: FilterDockProps) {
  const {
    domain,
    activeTrack,
    setActiveTrack,
    handleTrackTabKeyDown,
    officialCount,
    rumorCount,
    searchQuery,
    setSearchQuery,
    audienceFilter,
    setAudienceFilter,
    majorOnly,
    setMajorOnly,
    subscribedOnly,
    setSubscribedOnly,
    pinnedVendors,
    includePrereleases,
    toggleIncludePrereleases,
    prereleaseCount,
    hiddenPrereleaseCount,
    credibilityFilter,
    setCredibilityFilter,
    rumorTypeFilter,
    setRumorTypeFilter,
    selectedVendor,
    setSelectedVendor,
    activeVendors,
    togglePinVendor,
  } = props;
  return (
    <>
    <section className="sticky top-3 z-30 mx-auto max-w-4xl px-4">
      <div className="sticky-bar flex items-center gap-2 rounded-2xl p-2.5 sm:p-3">
        <div
          className="flex shrink-0 flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Feed tracks"
        >
          <button
            type="button"
            onClick={() => setActiveTrack("official")}
            role="tab"
            id="track-tab-official"
            aria-selected={activeTrack === "official"}
            aria-controls="feed-panel"
            tabIndex={activeTrack === "official" ? 0 : -1}
            onKeyDown={handleTrackTabKeyDown}
            className={`inline-flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
              activeTrack === "official"
                ? "bg-blue-600/18 text-blue-900 ring-1 ring-blue-600/35 shadow-xs dark:bg-blue-500/26 dark:text-blue-100 dark:ring-blue-400/45"
                : "bg-blue-500/[0.06] text-blue-800 ring-1 ring-blue-500/15 hover:bg-blue-500/12 dark:bg-blue-500/[0.08] dark:text-blue-200 dark:ring-blue-400/18 dark:hover:bg-blue-500/14"
            }`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Official</span>
            <span
              translate="no"
              className={`hidden rounded-full px-2 py-0.5 text-[11px] min-[480px]:inline-flex ${
                activeTrack === "official"
                  ? "bg-blue-600/15 text-blue-900 dark:bg-blue-300/20 dark:text-blue-50"
                  : "bg-blue-600/10 text-blue-800 dark:bg-blue-400/15 dark:text-blue-200"
              }`}
            >
              {officialCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTrack("rumor")}
            role="tab"
            id="track-tab-rumor"
            aria-selected={activeTrack === "rumor"}
            aria-controls="feed-panel"
            tabIndex={activeTrack === "rumor" ? 0 : -1}
            onKeyDown={handleTrackTabKeyDown}
            className={`inline-flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
              activeTrack === "rumor"
                ? "bg-amber-500/20 text-amber-950 ring-1 ring-amber-600/35 shadow-xs dark:bg-amber-500/24 dark:text-amber-100 dark:ring-amber-400/45"
                : "bg-amber-500/[0.07] text-amber-900 ring-1 ring-amber-500/18 hover:bg-amber-500/12 dark:bg-amber-500/[0.08] dark:text-amber-200 dark:ring-amber-400/18 dark:hover:bg-amber-500/14"
            }`}
          >
            <Radar className="h-4 w-4" aria-hidden="true" />
            <span>Signals</span>
            <span
              translate="no"
              className={`hidden rounded-full px-2 py-0.5 text-[11px] min-[480px]:inline-flex ${
                activeTrack === "rumor"
                  ? "bg-amber-600/15 text-amber-950 dark:bg-amber-300/20 dark:text-amber-50"
                  : "bg-amber-600/10 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200"
              }`}
            >
              {rumorCount}
            </span>
          </button>
        </div>
          <div className="relative min-w-0 flex-1 sm:ml-auto sm:max-w-64">
            <label htmlFor="feed-search" className="sr-only">
              Search updates
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-600 dark:text-neutral-400"
            />
            <input
              id="feed-search"
              type="search"
              aria-label="Search updates"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                domain === "hardware"
                  ? activeTrack === "official"
                    ? "Search GPUs, chips, CUDA, ROCm, MLX..."
                    : "Search silicon signals, HBM, benchmarks..."
                  : activeTrack === "official"
                  ? "Search models, features, SDKs..."
                  : "Search signals, leaks, analysis..."
              }
              className="inset-panel h-[44px] sm:h-[38px] w-full rounded-xl pl-8 pr-9 text-xs text-neutral-900 placeholder:text-neutral-600 focus:border-neutral-400 dark:text-neutral-100 dark:placeholder:text-neutral-400 dark:focus:border-white/30"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-black/[0.06] hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-white/[0.1] dark:hover:text-neutral-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
      </div>
    </section>

    {/* Track-specific filters (non-sticky) */}
    <section className="mx-auto mt-3 max-w-4xl px-4">
      <div className="surface-dock flex flex-col gap-3 rounded-3xl p-3.5 sm:p-4">
        <div className="flex flex-col gap-2">
          {activeTrack === "official" ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All", icon: Filter },
                  { id: "developer", label: "Developers", icon: Terminal },
                  { id: "general", label: "General", icon: User },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = audienceFilter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAudienceFilter(id)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-blue-600/16 text-blue-900 ring-1 ring-blue-600/35 shadow-xs dark:bg-blue-500/24 dark:text-blue-100 dark:ring-blue-400/45"
                        : "bg-black/[0.04] text-neutral-700 ring-1 ring-black/[0.07] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/[0.09] dark:hover:bg-white/[0.11]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setMajorOnly((v) => !v)}
                aria-pressed={majorOnly}
                className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  majorOnly
                    ? "bg-rose-500/16 text-rose-800 ring-1 ring-rose-500/35 shadow-xs dark:bg-rose-500/22 dark:text-rose-200 dark:ring-rose-400/45"
                    : "bg-black/[0.04] text-neutral-700 ring-1 ring-black/[0.07] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/[0.09] dark:hover:bg-white/[0.11]"
                }`}
              >
                <span>Major Only</span>
              </button>

              <button
                type="button"
                onClick={() => setSubscribedOnly((v) => !v)}
                aria-pressed={subscribedOnly}
                className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  subscribedOnly
                    ? "bg-amber-500/18 text-amber-950 ring-1 ring-amber-600/35 shadow-xs dark:bg-amber-500/22 dark:text-amber-100 dark:ring-amber-400/45"
                    : "bg-black/[0.04] text-neutral-700 ring-1 ring-black/[0.07] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/[0.09] dark:hover:bg-white/[0.11]"
                }`}
              >
                <Star
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 ${
                    subscribedOnly
                      ? "fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                      : ""
                  }`}
                />
                <span>Pinned ({pinnedVendors.length})</span>
              </button>

              <button
                type="button"
                onClick={toggleIncludePrereleases}
                aria-pressed={includePrereleases}
                title={
                  includePrereleases
                    ? "Hide pre-release builds"
                    : `Show ${prereleaseCount} hidden pre-release build${prereleaseCount === 1 ? "" : "s"}`
                }
                className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  includePrereleases
                    ? "bg-violet-500/16 text-violet-800 ring-1 ring-violet-500/35 shadow-xs dark:bg-violet-500/22 dark:text-violet-200 dark:ring-violet-400/45"
                    : "bg-black/[0.04] text-neutral-700 ring-1 ring-black/[0.07] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/[0.09] dark:hover:bg-white/[0.11]"
                }`}
              >
                <span>Pre-releases</span>
                {hiddenPrereleaseCount > 0 && (
                  <span
                    translate="no"
                    className="rounded-full bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-bold dark:bg-white/[0.1]"
                  >
                    {hiddenPrereleaseCount}
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All Credibility" },
                  { id: "high", label: "High" },
                  { id: "medium_plus", label: "Medium+" },
                  { id: "unverified_low", label: "Unverified / Low" },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCredibilityFilter(id)}
                  aria-pressed={credibilityFilter === id}
                  className={`inline-flex min-h-[44px] sm:min-h-[38px] items-center rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    credibilityFilter === id
                      ? "bg-amber-500/18 text-amber-950 ring-1 ring-amber-600/35 shadow-xs dark:bg-amber-500/22 dark:text-amber-100 dark:ring-amber-400/45"
                      : "bg-black/[0.04] text-neutral-700 ring-1 ring-black/[0.07] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/[0.09] dark:hover:bg-white/[0.11]"
                  }`}
                >
                  {label}
                </button>
              ))}

              <select
                value={rumorTypeFilter}
                onChange={(e) => setRumorTypeFilter(e.target.value as "all" | RumorType)}
                aria-label="Filter by signal type"
                className="inset-panel h-[44px] sm:h-[38px] rounded-xl px-2.5 text-xs font-medium text-neutral-800 focus:border-neutral-400 dark:text-neutral-200 dark:focus:border-white/30"
              >
                <option value="all" className="bg-white dark:bg-[#292a2d]">
                  All Signal Types
                </option>
                <option value="unreleased_leak" className="bg-white dark:bg-[#292a2d]">
                  Unreleased Leaks
                </option>
                <option value="insider_report" className="bg-white dark:bg-[#292a2d]">
                  Insider Reports
                </option>
                <option value="community_buzz" className="bg-white dark:bg-[#292a2d]">
                  Community Buzz
                </option>
                <option value="early_research" className="bg-white dark:bg-[#292a2d]">
                  Early Research
                </option>
              </select>
            </div>
          )}


        </div>

        {/* Row 3: Wrapped Vendor Chips (No horizontal scroll) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedVendor("all")}
            aria-pressed={selectedVendor === "all"}
            className={`min-h-[40px] sm:min-h-[32px] rounded-full px-3 py-1 text-xs font-medium transition ${
              selectedVendor === "all"
                ? activeTrack === "official"
                  ? "bg-blue-600/16 text-blue-900 ring-1 ring-blue-600/35 shadow-xs dark:bg-blue-500/24 dark:text-blue-100 dark:ring-blue-400/45"
                  : "bg-amber-500/18 text-amber-950 ring-1 ring-amber-600/35 shadow-xs dark:bg-amber-500/22 dark:text-amber-100 dark:ring-amber-400/45"
                : "bg-black/[0.04] text-neutral-700 ring-1 ring-black/[0.07] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/[0.09] dark:hover:bg-white/[0.11]"
            }`}
          >
            All Vendors
          </button>

          {activeVendors.map((vendor) => {
            const isSelected = selectedVendor === vendor;
            const isPinned = pinnedVendors.includes(vendor);
            return (
              <div
                key={vendor}
                className={`inline-flex min-h-[40px] sm:min-h-[32px] items-center rounded-full transition ${
                  isSelected
                    ? activeTrack === "official"
                      ? "bg-blue-600/16 text-blue-900 ring-1 ring-blue-600/35 shadow-xs dark:bg-blue-500/24 dark:text-blue-100 dark:ring-blue-400/45"
                      : "bg-amber-500/18 text-amber-950 ring-1 ring-amber-600/35 shadow-xs dark:bg-amber-500/22 dark:text-amber-100 dark:ring-amber-400/45"
                    : "bg-black/[0.04] text-neutral-700 ring-1 ring-black/[0.07] hover:bg-black/[0.08] dark:bg-white/[0.06] dark:text-neutral-200 dark:ring-white/[0.09] dark:hover:bg-white/[0.11]"
                }`}
              >
                <button
                  type="button"
                  translate="no"
                  onClick={() => setSelectedVendor(isSelected ? "all" : vendor)}
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-[40px] sm:min-h-[32px] items-center rounded-l-full py-1 pl-3 text-xs font-medium ${
                    activeTrack === "official"
                      ? "pr-1.5"
                      : "rounded-r-full pr-3"
                  }`}
                >
                  {vendor}
                </button>
                {activeTrack === "official" && (
                  <button
                    type="button"
                    onClick={() => togglePinVendor(vendor)}
                    title={isPinned ? `Unpin ${vendor}` : `Pin ${vendor}`}
                    aria-label={`Toggle ${vendor} subscription`}
                    aria-pressed={isPinned}
                    className="relative rounded-r-full py-1 pl-1 pr-2.5 after:absolute after:-inset-[9px] after:content-[''] hover:opacity-80"
                  >
                    <Star
                      aria-hidden="true"
                      className={`h-3 w-3 ${
                        isPinned
                          ? "fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400"
                          : isSelected
                          ? "text-blue-600/50 dark:text-blue-300/60"
                          : "text-neutral-600 dark:text-neutral-400"
                      }`}
                    />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
    </>
  );
}
