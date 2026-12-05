import type { UpdateItem } from "./types";

const PRERELEASE_KEYWORD =
  /\b(alpha|beta|nightly|canary|snapshot|preview|release candidate|pre-release|prerelease|early access)\b/i;
const PRERELEASE_VERSION =
  /(?:^|[^a-z0-9])v?\d+(?:\.\d+){0,3}[-_.](?:alpha|beta|rc|pre|preview|nightly|canary|snapshot|dev)(?:[.\-]?\d+)*\b/i;
const DEV_BUILD = /\bdev[.\-]\d{4,}\b/i;
const RC_VERSION = /(?:\b|[0-9])rc[.\-]?\d+\b/i;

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

/**
 * Stored `isPrerelease` is only trusted when true: the classifier improves over
 * time, so an older `false` must not pin a pre-release into the stable feed.
 */
export function isPrereleaseItem(
  item: Pick<UpdateItem, "isPrerelease" | "title"> & { headline?: string }
): boolean {
  if (item.isPrerelease) return true;
  return isPrereleaseVersion(item.title, item.headline);
}
