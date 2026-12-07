"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { AlertTriangle } from "lucide-react";
import { buildVendorHubs } from "@/lib/vendors";
import { filterUpdates } from "@/lib/filter";
import { isPrereleaseItem } from "@/lib/prerelease";
import { OfficialCard, RumorCard } from "./FeedCards";
import { SourcesModal } from "./SourcesModal";
import { UpdateBanner } from "./UpdateBanner";
import { FeedHeader, type ThemePreference } from "./FeedHeader";
import { FilterDock } from "./FilterDock";
import type {
  Audience,
  Domain,
  EvaluatorMode,
  RumorType,
  SourceConfig,
  SyncSourceReport,
  Track,
  UpdateItem,
} from "@/lib/types";

interface EvaluatorInfo {
  mode: EvaluatorMode;
  model: string;
}

interface UpdateFeedClientProps {
  domain?: Domain;
  initialVendor?: string;
  initialUpdates: UpdateItem[];
  initialLastSyncedAt: string | null;
  initialSyncLogs: SyncSourceReport[];
  sources: SourceConfig[];
  evaluator: EvaluatorInfo;
  initialBuildId: string;
}

const SUBSCRIPTIONS_KEY_AI = "intelligence-update:pinned-vendors";
const SUBSCRIPTIONS_KEY_HARDWARE = "intelligence-update:pinned-vendors:hardware";
const DEFAULT_PINNED_AI = ["OpenAI", "Anthropic", "Google", "Cursor"];
const DEFAULT_PINNED_HARDWARE = ["NVIDIA", "AMD", "Apple", "Intel"];
const THEME_KEY = "intelligence-update:theme";
const INCLUDE_PRERELEASES_KEY = "intelligence-update:include-prereleases";
const POLL_INTERVAL_MS = 5 * 60 * 1000;
const VISIBILITY_THROTTLE_MS = 30 * 1000;
const PAGE_SIZE = 20;

export function UpdateFeedClient({
  domain = "ai",
  initialVendor,
  initialUpdates,
  initialLastSyncedAt,
  initialSyncLogs,
  sources,
  evaluator: initialEvaluator,
  initialBuildId,
}: UpdateFeedClientProps) {
  const vendorHubs = useMemo(() => buildVendorHubs(sources, domain), [sources, domain]);
  const subscriptionsKey =
    domain === "hardware" ? SUBSCRIPTIONS_KEY_HARDWARE : SUBSCRIPTIONS_KEY_AI;
  const defaultPinned =
    domain === "hardware" ? DEFAULT_PINNED_HARDWARE : DEFAULT_PINNED_AI;
  const [updates, setUpdates] = useState<UpdateItem[]>(initialUpdates);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(initialLastSyncedAt);
  const [syncLogs, setSyncLogs] = useState<SyncSourceReport[]>(initialSyncLogs);
  const [evaluator, setEvaluator] = useState<EvaluatorInfo>(initialEvaluator);
  const [availableBuildId, setAvailableBuildId] = useState<string | null>(null);
  const [dismissedBuildId, setDismissedBuildId] = useState<string | null>(null);

  const [activeTrack, setActiveTrack] = useState<Track>("official");

  // Official filters
  const [audienceFilter, setAudienceFilter] = useState<"all" | Audience>("all");
  const [majorOnly, setMajorOnly] = useState(false);
  const [subscribedOnly, setSubscribedOnly] = useState(false);
  const [includePrereleases, setIncludePrereleases] = useState(false);
  const [selectedOfficialVendor, setSelectedOfficialVendor] = useState<string>(
    initialVendor ?? "all"
  );

  // Rumor filters
  const [credibilityFilter, setCredibilityFilter] = useState<
    "all" | "high" | "medium_plus" | "unverified_low"
  >("all");
  const [rumorTypeFilter, setRumorTypeFilter] = useState<"all" | RumorType>("all");
  const [selectedRumorVendor, setSelectedRumorVendor] = useState<string>("all");

  const [searchQuery, setSearchQuery] = useState("");
  const [pinnedVendors, setPinnedVendors] = useState<string[]>(defaultPinned);

  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [theme, setTheme] = useState<ThemePreference>("system");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const isPollingRef = useRef(false);
  const lastFetchedAtRef = useRef<number>(Date.now());
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_KEY);
      if (savedTheme === "system" || savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
      }
      const saved = window.localStorage.getItem(subscriptionsKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setPinnedVendors(parsed.filter((v): v is string => typeof v === "string"));
          return;
        }
      }
      setPinnedVendors(defaultPinned);
    } catch {
      // ignore localStorage errors
    }
  }, [subscriptionsKey, defaultPinned]);

  useEffect(() => {
    try {
      setIncludePrereleases(
        window.localStorage.getItem(INCLUDE_PRERELEASES_KEY) === "1"
      );
    } catch {
      // ignore localStorage errors
    }
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const isDark = theme === "dark" || (theme === "system" && mediaQuery.matches);
      document.documentElement.classList.toggle("dark", isDark);
      const themeColorMeta = document.querySelector('meta[name="theme-color"]');
      if (themeColorMeta) {
        themeColorMeta.setAttribute("content", isDark ? "#202124" : "#f5f5f7");
      }
    };

    applyTheme();
    if (theme === "system") {
      mediaQuery.addEventListener("change", applyTheme);
      return () => mediaQuery.removeEventListener("change", applyTheme);
    }
    return undefined;
  }, [theme]);


  const handleSelectTheme = (next: ThemePreference) => {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore localStorage errors
    }
  };

  const refreshFromServer = useCallback(async () => {
    if (isPollingRef.current) return;
    isPollingRef.current = true;
    try {
      const apiDomain = domain === "hardware" ? "compute" : "ai";
      const res = await fetch(`/api/updates?domain=${apiDomain}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        updates?: UpdateItem[];
        syncLogs?: SyncSourceReport[];
        lastSyncedAt?: string | null;
        evaluator?: EvaluatorInfo;
        buildId?: string;
      };
      if (Array.isArray(data.updates)) setUpdates(data.updates);
      if (Array.isArray(data.syncLogs)) setSyncLogs(data.syncLogs);
      if (data.lastSyncedAt !== undefined) setLastSyncedAt(data.lastSyncedAt);
      if (data.evaluator) setEvaluator(data.evaluator);
      if (data.buildId && initialBuildId && data.buildId !== initialBuildId) {
        setAvailableBuildId(data.buildId);
      }
      const now = Date.now();
      lastFetchedAtRef.current = now;
    } catch {
      // Ignore transient polling errors
    } finally {
      isPollingRef.current = false;
    }
  }, [domain, initialBuildId]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshFromServer();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastFetchedAtRef.current >= VISIBILITY_THROTTLE_MS
      ) {
        void refreshFromServer();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [refreshFromServer]);

  const togglePinVendor = (vendor: string) => {
    setPinnedVendors((prev) => {
      const next = prev.includes(vendor)
        ? prev.filter((v) => v !== vendor)
        : [...prev, vendor];
      try {
        window.localStorage.setItem(subscriptionsKey, JSON.stringify(next));
      } catch {
        // ignore localStorage errors
      }
      return next;
    });
  };

  const toggleIncludePrereleases = () => {
    setIncludePrereleases((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(INCLUDE_PRERELEASES_KEY, next ? "1" : "0");
      } catch {
        // ignore localStorage errors
      }
      return next;
    });
  };

  const officialItems = useMemo(
    () => updates.filter((u) => u.track === "official"),
    [updates]
  );
  const rumorItems = useMemo(() => updates.filter((u) => u.track === "rumor"), [updates]);

  const prereleaseCount = useMemo(
    () => officialItems.filter(isPrereleaseItem).length,
    [officialItems]
  );
  const visibleOfficialItems = useMemo(
    () =>
      includePrereleases
        ? officialItems
        : officialItems.filter((item) => !isPrereleaseItem(item)),
    [officialItems, includePrereleases]
  );
  const hiddenPrereleaseCount = includePrereleases ? 0 : prereleaseCount;

  const officialVendors = useMemo(
    () =>
      Array.from(
        new Set(sources.filter((s) => s.track === "official").map((s) => s.vendor))
      ),
    [sources]
  );

  const rumorVendors = useMemo(() => {
    const set = new Set<string>();
    for (const item of rumorItems) {
      if (item.vendor) set.add(item.vendor);
    }
    return Array.from(set);
  }, [rumorItems]);

  const activeVendors = activeTrack === "official" ? officialVendors : rumorVendors;
  const selectedVendor =
    activeTrack === "official" ? selectedOfficialVendor : selectedRumorVendor;
  const setSelectedVendor =
    activeTrack === "official" ? setSelectedOfficialVendor : setSelectedRumorVendor;

  const filteredUpdates = useMemo(() => {
    const base = activeTrack === "official" ? visibleOfficialItems : rumorItems;

    return filterUpdates(base, {
      track: activeTrack,
      audience: activeTrack === "official" ? audienceFilter : "all",
      importance: activeTrack === "official" && majorOnly ? "major" : "all",
      credibility: activeTrack === "rumor" ? credibilityFilter : "all",
      vendor: selectedVendor,
      query: searchQuery,
      subscribedOnly: activeTrack === "official" && subscribedOnly,
      pinnedVendors,
      rumorType: activeTrack === "rumor" ? rumorTypeFilter : "all",
    });
  }, [
    activeTrack,
    visibleOfficialItems,
    rumorItems,
    audienceFilter,
    majorOnly,
    subscribedOnly,
    pinnedVendors,
    selectedVendor,
    credibilityFilter,
    rumorTypeFilter,
    searchQuery,
  ]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    activeTrack,
    audienceFilter,
    majorOnly,
    subscribedOnly,
    selectedOfficialVendor,
    includePrereleases,
    credibilityFilter,
    rumorTypeFilter,
    selectedRumorVendor,
    searchQuery,
  ]);

  const visibleUpdates = useMemo(
    () => filteredUpdates.slice(0, visibleCount),
    [filteredUpdates, visibleCount]
  );
  const hasMore = visibleUpdates.length < filteredUpdates.length;

  useEffect(() => {
    if (!hasMore) return undefined;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredUpdates.length));
        }
      },
      { rootMargin: "320px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, visibleCount, filteredUpdates.length]);

  const logBySourceId = useMemo(
    () => new Map(syncLogs.map((l) => [l.sourceId, l])),
    [syncLogs]
  );

  const okSourceCount = useMemo(
    () => syncLogs.filter((l) => l.status === "ok").length,
    [syncLogs]
  );

  const officialSources = useMemo(
    () => sources.filter((s) => s.track === "official"),
    [sources]
  );
  const rumorSources = useMemo(
    () => sources.filter((s) => s.track === "rumor"),
    [sources]
  );

  const resetActiveFilters = () => {
    setSearchQuery("");
    if (activeTrack === "official") {
      setAudienceFilter("all");
      setMajorOnly(false);
      setSubscribedOnly(false);
      setSelectedOfficialVendor("all");
      if (includePrereleases) toggleIncludePrereleases();
    } else {
      setCredibilityFilter("all");
      setRumorTypeFilter("all");
      setSelectedRumorVendor("all");
    }
  };

  const activeTotal =
    activeTrack === "official" ? visibleOfficialItems.length : rumorItems.length;
  const showUpdateBanner = Boolean(
    availableBuildId && availableBuildId !== dismissedBuildId
  );

  const handleTrackTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const nextTrack: Track =
      event.key === "Home"
        ? "official"
        : event.key === "End"
        ? "rumor"
        : activeTrack === "official"
        ? "rumor"
        : "official";
    setActiveTrack(nextTrack);
    window.requestAnimationFrame(() => {
      document.getElementById(`track-tab-${nextTrack}`)?.focus();
    });
  };

  return (
    <div className="min-h-screen pb-16">
      <FeedHeader
        domain={domain}
        initialVendor={initialVendor}
        sourcesCount={sources.length}
        sourcesOpen={sourcesOpen}
        theme={theme}
        onOpenSources={() => setSourcesOpen(true)}
        onSelectTheme={handleSelectTheme}
        lastSyncedAt={lastSyncedAt}
        visibleCount={visibleUpdates.length}
        filteredCount={filteredUpdates.length}
        activeTotal={activeTotal}
      />

      <FilterDock
        domain={domain}
        activeTrack={activeTrack}
        setActiveTrack={setActiveTrack}
        handleTrackTabKeyDown={handleTrackTabKeyDown}
        officialCount={visibleOfficialItems.length}
        rumorCount={rumorItems.length}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        audienceFilter={audienceFilter}
        setAudienceFilter={setAudienceFilter}
        majorOnly={majorOnly}
        setMajorOnly={setMajorOnly}
        subscribedOnly={subscribedOnly}
        setSubscribedOnly={setSubscribedOnly}
        pinnedVendors={pinnedVendors}
        includePrereleases={includePrereleases}
        toggleIncludePrereleases={toggleIncludePrereleases}
        prereleaseCount={prereleaseCount}
        hiddenPrereleaseCount={hiddenPrereleaseCount}
        credibilityFilter={credibilityFilter}
        setCredibilityFilter={setCredibilityFilter}
        rumorTypeFilter={rumorTypeFilter}
        setRumorTypeFilter={setRumorTypeFilter}
        selectedVendor={selectedVendor}
        setSelectedVendor={setSelectedVendor}
        activeVendors={activeVendors}
        togglePinVendor={togglePinVendor}
      />

      {/* Main Feed */}
      <main className="mx-auto mt-5 max-w-4xl px-4">
        <div
          id="feed-panel"
          role="tabpanel"
          aria-labelledby={`track-tab-${activeTrack}`}
        >
        {initialVendor && (
          <div className="surface-card mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3">
            <div>
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-600 dark:text-neutral-400"
              >
                <Link
                  href={domain === "hardware" ? "/compute" : "/ai"}
                  className="transition hover:text-neutral-900 dark:hover:text-neutral-100"
                >
                  {domain === "hardware" ? "Compute" : "AI"}
                </Link>
                <span aria-hidden="true">/</span>
                <span translate="no" className="text-neutral-800 dark:text-neutral-200">
                  {initialVendor}
                </span>
              </nav>
              <h1
                translate="no"
                className="mt-0.5 text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-50"
              >
                {initialVendor} Updates
              </h1>
            </div>
            <Link
              href={domain === "hardware" ? "/compute" : "/ai"}
              className="rounded-xl bg-black/[0.05] px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-black/[0.09] dark:bg-white/[0.08] dark:text-neutral-200 dark:hover:bg-white/[0.14]"
            >
              View All {domain === "hardware" ? "Compute" : "AI"}
            </Link>
          </div>
        )}
        {activeTrack === "rumor" && (
          <div className="mb-3 flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-200">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            />
            <div className="space-y-1">
              <p>
                <strong>How Signals Works:</strong>{" "}
                {domain === "hardware"
                  ? "Collects silicon/GPU leaks, foundry & HBM supply-chain reports, architecture deep dives, and community threads across "
                  : "Collects unconfirmed leaks, press scoops, early papers, and community threads across "}
                <span translate="no">{rumorSources.length}</span> sources every hour.
              </p>
              <p className="text-amber-900 dark:text-amber-200">
                Incoming items pass 2-stage deduplication (canonical URL matching + 72h
                semantic clustering that merges corroborating sources), spam filtering, and
                structured briefing synthesis (claim, impact, evidence, caveat) with 0–100
                credibility scoring{" "}
                {evaluator.mode === "openrouter" ? (
                  <>
                    by <span translate="no">OpenRouter ({evaluator.model})</span>
                  </>
                ) : evaluator.mode === "gemini" ? (
                  <>
                    by <span translate="no">Gemini ({evaluator.model})</span>
                  </>
                ) : (
                  "via rule-based fallback"
                )}
                .
              </p>
            </div>
          </div>
        )}

        {filteredUpdates.length === 0 ? (
          <div className="surface-card rounded-3xl p-10 text-center">
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {(activeTrack === "official" ? officialItems.length : rumorItems.length) === 0
                ? `No ${activeTrack === "official" ? "official updates" : "signals"} collected yet.`
                : "No items match your active filters."}
            </p>
            <p className="mt-1.5 text-xs text-neutral-600 dark:text-neutral-400">
              {(activeTrack === "official" ? officialItems.length : rumorItems.length) === 0
                ? "Updates are collected automatically every 30 minutes."
                : "Reset filters or try a different search query."}
            </p>
            {searchQuery && (
              <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
                No results for{" "}
                <span translate="no" className="font-semibold text-neutral-800 dark:text-neutral-200">
                  “{searchQuery}”
                </span>
              </p>
            )}
            {(activeTrack === "official" ? officialItems.length : rumorItems.length) > 0 && (
              <button
                type="button"
                onClick={resetActiveFilters}
                className="inset-panel mt-4 inline-flex min-h-[44px] items-center rounded-xl px-4 py-2 text-xs font-medium text-neutral-700 hover:bg-black/[0.06] dark:text-neutral-200 dark:hover:bg-white/[0.1]"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {visibleUpdates.map((item) =>
              item.track === "rumor" && item.rumor ? (
                <RumorCard key={item.id} item={item} evaluatorModel={evaluator.model} />
              ) : (
                <OfficialCard key={item.id} item={item} />
              ),
            )}

            {hasMore && (
              <div
                ref={loadMoreRef}
                key={`${activeTrack}-${visibleUpdates.length}-${filteredUpdates.length}`}
                className="flex justify-center pt-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, filteredUpdates.length))
                  }
                  className="surface-card inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-neutral-600 transition hover:bg-white/90 dark:text-neutral-300 dark:hover:bg-white/[0.12]"
                >
                  <span>Load more updates</span>
                  <span translate="no" className="text-neutral-600 dark:text-neutral-400">
                    ({visibleUpdates.length} / {filteredUpdates.length})
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
        </div>
      </main>

      {/* SEO Vendor Hub & Feed Links Footer */}
      <footer className="mx-auto mt-10 max-w-4xl px-4 pb-6">
        <div className="surface-card rounded-2xl px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
              {domain === "hardware" ? "Compute Vendors" : "AI Vendors"}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
              <Link href="/ai" className="hover:text-neutral-900 dark:hover:text-neutral-100">
                AI Feed
              </Link>
              <Link href="/compute" className="hover:text-neutral-900 dark:hover:text-neutral-100">
                Compute Feed
              </Link>
              <a
                href="/ai/rss.xml"
                className="hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                AI RSS
              </a>
              <a
                href="/compute/rss.xml"
                className="hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                Compute RSS
              </a>
              <a
                href="/sitemap.xml"
                className="hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                Sitemap
              </a>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {vendorHubs.map((hub) => {
              const isCurrent = initialVendor === hub.vendor;
              return (
                <Link
                  key={hub.slug}
                  href={hub.path}
                  translate="no"
                  className={`inline-flex min-h-[40px] items-center whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    isCurrent
                      ? "bg-blue-600/16 text-blue-900 ring-1 ring-blue-600/35 dark:bg-blue-500/24 dark:text-blue-100 dark:ring-blue-400/45"
                      : "bg-black/[0.04] text-neutral-600 ring-1 ring-black/[0.06] hover:bg-black/[0.08] hover:text-neutral-900 dark:bg-white/[0.05] dark:text-neutral-300 dark:ring-white/[0.08] dark:hover:bg-white/[0.1] dark:hover:text-white"
                  }`}
                >
                  {hub.vendor}
                </Link>
              );
            })}
          </div>
        </div>
      </footer>

      {sourcesOpen && (
        <SourcesModal
          sources={sources}
          officialSources={officialSources}
          rumorSources={rumorSources}
          syncLogs={syncLogs}
          okSourceCount={okSourceCount}
          logBySourceId={logBySourceId}
          onClose={() => setSourcesOpen(false)}
        />
      )}

      {showUpdateBanner && (
        <UpdateBanner onDismiss={() => setDismissedBuildId(availableBuildId)} />
      )}
    </div>
  );
}
