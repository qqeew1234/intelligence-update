import { isCredibilityFilter, type CredibilityFilter } from "./filter";
import type { Audience, RumorType, Track } from "./types";

export interface FeedFilterState {
  track: Track;
  query: string;
  /** Active-track vendor, or "all". On vendor hub pages the route vendor is the default. */
  vendor: string;
  audience: "all" | Audience;
  majorOnly: boolean;
  subscribedOnly: boolean;
  includePrereleases: boolean;
  credibility: CredibilityFilter;
  rumorType: "all" | RumorType;
}

const RUMOR_TYPES: ReadonlySet<string> = new Set<RumorType>([
  "unreleased_leak",
  "insider_report",
  "community_buzz",
  "early_research",
]);

export function isRumorType(value: string): value is RumorType {
  return RUMOR_TYPES.has(value);
}

function parseBoolean(value: string | null): boolean {
  return value === "1" || value === "true";
}

/**
 * Parse filter state from a query string. Defaults are omitted from the URL:
 * track=official, vendor=defaultVendor, and every filter at rest.
 * On a vendor hub page the route vendor is canonical — a foreign `vendor`
 * param is clamped back to the hub vendor.
 */
export function parseFeedFilters(
  params: Pick<URLSearchParams, "get">,
  defaultVendor: string
): FeedFilterState {
  const rawTrack = params.get("track");
  const rawVendor = params.get("vendor")?.trim() || null;
  let vendor = rawVendor ?? defaultVendor;
  if (defaultVendor !== "all" && vendor !== "all" && vendor !== defaultVendor) {
    vendor = defaultVendor;
  }

  const rawAudience = params.get("audience");
  const rawCredibility = params.get("credibility") ?? "";
  const rawRumorType = params.get("rumorType");

  return {
    track: rawTrack === "rumor" ? "rumor" : "official",
    query: params.get("q") ?? "",
    vendor,
    audience:
      rawAudience === "developer" || rawAudience === "general" ? rawAudience : "all",
    majorOnly: parseBoolean(params.get("major")),
    subscribedOnly: parseBoolean(params.get("subscribed")),
    includePrereleases: parseBoolean(params.get("prerelease")),
    credibility: isCredibilityFilter(rawCredibility) ? rawCredibility : "all",
    rumorType:
      rawRumorType && RUMOR_TYPES.has(rawRumorType)
        ? (rawRumorType as RumorType)
        : "all",
  };
}

export function serializeFeedFilters(
  filters: FeedFilterState,
  defaultVendor: string
): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.track !== "official") params.set("track", filters.track);
  if (filters.query) params.set("q", filters.query);
  if (filters.vendor !== defaultVendor) params.set("vendor", filters.vendor);
  if (filters.audience !== "all") params.set("audience", filters.audience);
  if (filters.majorOnly) params.set("major", "1");
  if (filters.subscribedOnly) params.set("subscribed", "1");
  if (filters.includePrereleases) params.set("prerelease", "1");
  if (filters.credibility !== "all") params.set("credibility", filters.credibility);
  if (filters.rumorType !== "all") params.set("rumorType", filters.rumorType);
  return params;
}
