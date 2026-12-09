"use client";

import { useCallback, useMemo, type Dispatch, type SetStateAction } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { CredibilityFilter } from "@/lib/filter";
import {
  parseFeedFilters,
  serializeFeedFilters,
  type FeedFilterState,
} from "@/lib/feedFilterParams";
import type { Audience, RumorType, Track } from "@/lib/types";

export type { FeedFilterState } from "@/lib/feedFilterParams";

export interface UseFeedFiltersResult {
  filters: FeedFilterState;
  setActiveTrack: Dispatch<SetStateAction<Track>>;
  setSearchQuery: Dispatch<SetStateAction<string>>;
  setSelectedVendor: Dispatch<SetStateAction<string>>;
  setAudienceFilter: Dispatch<SetStateAction<"all" | Audience>>;
  setMajorOnly: Dispatch<SetStateAction<boolean>>;
  setSubscribedOnly: Dispatch<SetStateAction<boolean>>;
  setIncludePrereleases: Dispatch<SetStateAction<boolean>>;
  setCredibilityFilter: Dispatch<SetStateAction<CredibilityFilter>>;
  setRumorTypeFilter: Dispatch<SetStateAction<"all" | RumorType>>;
  resetFilters: () => void;
}

function resolve<T>(action: SetStateAction<T>, prev: T): T {
  return typeof action === "function"
    ? (action as (prev: T) => T)(prev)
    : action;
}

/**
 * URL-backed feed filters. The query string is the single source of truth, so
 * links are shareable and back/forward restores filter state.
 *
 * History semantics: track changes push a new entry (back returns to the
 * previous tab); every other filter replaces the current entry so typing and
 * toggling do not spam the history stack. Updates go through the native
 * History API, which Next.js integrates with useSearchParams without
 * re-rendering the server page.
 */
export function useFeedFilters(options: {
  initialVendor?: string;
}): UseFeedFiltersResult {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const defaultVendor = options.initialVendor ?? "all";

  const filters = useMemo(
    () => parseFeedFilters(searchParams, defaultVendor),
    [searchParams, defaultVendor]
  );

  const applyFilters = useCallback(
    (updater: (prev: FeedFilterState) => FeedFilterState, mode: "push" | "replace") => {
      const next = updater(filters);
      const query = serializeFeedFilters(next, defaultVendor).toString();
      const url = query ? `${pathname}?${query}` : pathname;
      if (mode === "push") {
        window.history.pushState(null, "", url);
      } else {
        window.history.replaceState(null, "", url);
      }
    },
    [filters, pathname, defaultVendor]
  );

  const patch = useCallback(
    (partial: Partial<FeedFilterState>) => {
      applyFilters((prev) => ({ ...prev, ...partial }), "replace");
    },
    [applyFilters]
  );

  const setActiveTrack = useCallback<Dispatch<SetStateAction<Track>>>(
    (action) =>
      applyFilters((prev) => ({ ...prev, track: resolve(action, prev.track) }), "push"),
    [applyFilters]
  );

  const setSearchQuery = useCallback<Dispatch<SetStateAction<string>>>(
    (action) => patch({ query: resolve(action, filters.query) }),
    [patch, filters.query]
  );

  const setSelectedVendor = useCallback<Dispatch<SetStateAction<string>>>(
    (action) => patch({ vendor: resolve(action, filters.vendor) }),
    [patch, filters.vendor]
  );

  const setAudienceFilter = useCallback<
    Dispatch<SetStateAction<"all" | Audience>>
  >(
    (action) => patch({ audience: resolve(action, filters.audience) }),
    [patch, filters.audience]
  );

  const setMajorOnly = useCallback<Dispatch<SetStateAction<boolean>>>(
    (action) => patch({ majorOnly: resolve(action, filters.majorOnly) }),
    [patch, filters.majorOnly]
  );

  const setSubscribedOnly = useCallback<Dispatch<SetStateAction<boolean>>>(
    (action) => patch({ subscribedOnly: resolve(action, filters.subscribedOnly) }),
    [patch, filters.subscribedOnly]
  );

  const setIncludePrereleases = useCallback<Dispatch<SetStateAction<boolean>>>(
    (action) =>
      patch({ includePrereleases: resolve(action, filters.includePrereleases) }),
    [patch, filters.includePrereleases]
  );

  const setCredibilityFilter = useCallback<Dispatch<SetStateAction<CredibilityFilter>>>(
    (action) => patch({ credibility: resolve(action, filters.credibility) }),
    [patch, filters.credibility]
  );

  const setRumorTypeFilter = useCallback<Dispatch<SetStateAction<"all" | RumorType>>>(
    (action) => patch({ rumorType: resolve(action, filters.rumorType) }),
    [patch, filters.rumorType]
  );

  const resetFilters = useCallback(() => {
    applyFilters(
      (prev) => ({
        track: prev.track,
        query: "",
        vendor: defaultVendor,
        audience: "all",
        majorOnly: false,
        subscribedOnly: false,
        includePrereleases: false,
        credibility: "all",
        rumorType: "all",
      }),
      "replace"
    );
  }, [applyFilters, defaultVendor]);

  return {
    filters,
    setActiveTrack,
    setSearchQuery,
    setSelectedVendor,
    setAudienceFilter,
    setMajorOnly,
    setSubscribedOnly,
    setIncludePrereleases,
    setCredibilityFilter,
    setRumorTypeFilter,
    resetFilters,
  };
}
