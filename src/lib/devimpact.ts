/**
 * Client-safe helpers for Developer Note rendering.
 *
 * This module must stay free of Node built-ins so it can be imported from
 * client components. Server-side code re-exports these helpers from
 * `./text` for backwards compatibility.
 */

/**
 * Detect the previously generated generic Developer Note templates.
 */
export function isGenericDevImpact(text?: string | null): boolean {
  if (!text) return false;
  const normalized = text.trim().replace(/\s+/g, " ").toLowerCase();
  return (
    normalized ===
      "check model specifications, pricing, or api documentation updates." ||
    /^review .+ release notes for (?:sdk, cli, or workflow changes|driver, kernel, or inference runtime compatibility)\.$/.test(
      normalized
    )
  );
}