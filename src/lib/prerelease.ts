import type { UpdateItem } from "./types";

const PRERELEASE_KEYWORD =
  /\b(alpha|beta|nightly|canary|snapshot|preview|release candidate|pre-release|prerelease|early access)\b/i;
const PRERELEASE_VERSION =
  /(?:^|[^a-z0-9])v?\d+(?:\.\d+){0,3}[-_.](?:alpha|beta|rc|pre|preview|nightly|canary|snapshot|dev)(?:[.\-]?\d+)*\b/i;
const DEV_BUILD = /\bdev[.\-]\d{4,}\b/i;
const RC_VERSION = /\brc[.\-]?\d+\b/i;

/**
 * Detect release-note titles that describe a pre-release build.
 * Uses title text only so stable items such as "llama.cpp b12974" are not demoted.
 */
export function isPrereleaseVersion(title: string, extra?: string): boolean {
  const text = `${title ?? ""} ${extra ?? ""}`.trim();
  if (!text) return false;
  return (
    PRERELEASE_KEYWORD.test(text) ||
    PRERELEASE_VERSION.test(text) ||
    DEV_BUILD.test(text) ||
    RC_VERSION.test(text)
  );
}

export function isPrereleaseItem(item: Pick<UpdateItem, "isPrerelease" | "title">): boolean {
  return item.isPrerelease ?? isPrereleaseVersion(item.title);
}
