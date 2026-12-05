import { sanitizeSummaryLines, isGenericDevImpact } from "./text";
import { isPrereleaseItem, isPrereleaseVersion } from "./prerelease";
import type { UpdateItem } from "./types";

export { isPrereleaseItem, isPrereleaseVersion } from "./prerelease";

export const MAX_STABLE_OFFICIAL_ITEMS = 120;
export const MAX_PRERELEASE_ITEMS = 30;

/**
 * Normalize an official item before storage so stale KV entries also get cleaned.
 * Rumors are returned unchanged.
 */
export function normalizeStoredOfficialItem(item: UpdateItem): UpdateItem {
  if (item.track !== "official") return item;

  const prerelease = item.isPrerelease ?? isPrereleaseVersion(item.title, item.headline);
  const devImpact = isGenericDevImpact(item.devImpact) ? undefined : item.devImpact;

  return {
    ...item,
    isPrerelease: prerelease,
    importance: prerelease ? "patch" : item.importance,
    summary: sanitizeSummaryLines(item.summary ?? []),
    devImpact,
  };
}

function publishedTime(item: UpdateItem): number {
  const time = Date.parse(item.publishedAt);
  return Number.isFinite(time) ? time : 0;
}

/**
 * Keep a bounded official feed with separate slots for stable and pre-release items.
 */
export function selectOfficialItemsForStorage(items: UpdateItem[], max = 150): UpdateItem[] {
  const sorted = [...items].sort((a, b) => publishedTime(b) - publishedTime(a));
  const prerelease = sorted.filter(isPrereleaseItem).slice(0, MAX_PRERELEASE_ITEMS);
  const stableLimit = Math.min(
    MAX_STABLE_OFFICIAL_ITEMS + Math.max(0, MAX_PRERELEASE_ITEMS - prerelease.length),
    Math.max(0, max - prerelease.length)
  );
  const stable = sorted.filter((item) => !isPrereleaseItem(item)).slice(0, stableLimit);
  return [...stable, ...prerelease].sort((a, b) => publishedTime(b) - publishedTime(a));
}
