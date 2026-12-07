"use client";

import { useEffect, useState } from "react";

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
  const [label, setLabel] = useState<string | null>(() => (iso ? formatUtcAbsolute(iso) : null));

  useEffect(() => {
    if (!iso) {
      setLabel(null);
      return;
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      setLabel("Unknown time");
      return;
    }
    setLabel(
      date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      })
    );
  }, [iso]);

  return label;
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

/**
 * Self-ticking relative timestamp. Each instance owns its 30s tick, so a
 * clock update re-renders only this label instead of the whole feed list.
 * Callers can wrap cards in React.memo and pass a stable `item` prop.
 */
export function RelativeTime({
  iso,
  className,
}: {
  iso: string | null;
  className?: string;
}) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), RELATIVE_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);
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

interface FeedTimeProps {
  iso: string;
  children: React.ReactNode;
  className?: string;
}

export function FeedTime({ iso, children, className }: FeedTimeProps) {
  const absolute = useLocalizedAbsoluteTime(iso);
  return (
    <time
      dateTime={iso}
      title={absolute ?? undefined}
      suppressHydrationWarning
      className={className}
    >
      {children}
    </time>
  );
}
