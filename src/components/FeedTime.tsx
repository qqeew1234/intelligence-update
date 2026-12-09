"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Format an ISO timestamp in UTC without relying on the host timezone.
 */
export function formatUtcAbsolute(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate()
  )} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}

/**
 * Start with a deterministic UTC label for SSR, then switch to the visitor's locale after hydration.
 */
export function useLocalizedAbsoluteTime(iso: string | null | undefined): string | null {
  const [localized, setLocalized] = useState(false);
  useEffect(() => {
    setLocalized(true);
  }, []);

  return useMemo(() => {
    if (!iso) return null;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Unknown time";
    if (!localized) return formatUtcAbsolute(iso);
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
  }, [iso, localized]);
}

export function formatRelativeTime(iso: string | null, nowMs: number): string {
  if (!iso) return "Never synced";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "Unknown";
  const diffSec = Math.floor((nowMs - time) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const RELATIVE_TICK_MS = 30 * 1000;

const RelativeTimeContext = createContext<number | null>(null);

/**
 * Single shared 30s ticker for every RelativeTime on the page. Wrap the feed
 * once instead of giving each card its own interval; tick updates bypass
 * memoized cards and re-render only the time labels that consume the context.
 */
export function RelativeTimeProvider({ children }: { children: ReactNode }) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), RELATIVE_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <RelativeTimeContext.Provider value={nowMs}>{children}</RelativeTimeContext.Provider>
  );
}

export function RelativeTime({
  iso,
  className,
}: {
  iso: string | null;
  className?: string;
}) {
  const sharedNow = useContext(RelativeTimeContext);
  const [ownNowMs, setOwnNowMs] = useState<number>(() => Date.now());
  const hasProvider = sharedNow !== null;
  useEffect(() => {
    if (hasProvider) return undefined;
    const timer = window.setInterval(() => setOwnNowMs(Date.now()), RELATIVE_TICK_MS);
    return () => window.clearInterval(timer);
  }, [hasProvider]);
  const nowMs = sharedNow ?? ownNowMs;
  const absolute = useLocalizedAbsoluteTime(iso);
  if (!iso) return <span className={className}>Never synced</span>;
  return (
    <time
      dateTime={iso}
      title={absolute ?? undefined}
      suppressHydrationWarning
      className={className}
    >
      {formatRelativeTime(iso, nowMs)}
    </time>
  );
}
