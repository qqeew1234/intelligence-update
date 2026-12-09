/**
 * Parse a JSON-encoded string array from localStorage.
 * Returns null when the value is absent or not a JSON array, so callers can
 * fall back to their defaults; non-string entries are dropped.
 */
export function parseStringArray(raw: string | null): string[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((v): v is string => typeof v === "string");
  } catch {
    return null;
  }
}
