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
