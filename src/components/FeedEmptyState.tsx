import { Button } from "./ui";
import type { Track } from "@/lib/types";

export function FeedEmptyState({
  activeTrack,
  activeCount,
  searchQuery,
  onReset,
}: {
  activeTrack: Track;
  /** Number of items in the active track before filtering. */
  activeCount: number;
  searchQuery: string;
  onReset: () => void;
}) {
  const isEmptyTrack = activeCount === 0;
  return (
    <div className="surface-card rounded-lg p-10 text-center">
      <p className="text-sm font-semibold text-ink">
        {isEmptyTrack
          ? `No ${activeTrack === "official" ? "official updates" : "signals"} collected yet.`
          : "No items match your active filters."}
      </p>
      <p className="mt-1.5 text-xs text-ink-subtle">
        {isEmptyTrack
          ? "Updates are collected automatically every 30 minutes."
          : "Reset filters or try a different search query."}
      </p>
      {searchQuery && (
        <p className="mt-2 text-xs text-ink-subtle">
          No results for{" "}
          <span translate="no" className="font-semibold text-ink-muted">
            “{searchQuery}”
          </span>
        </p>
      )}
      {!isEmptyTrack && (
        <Button onClick={onReset} className="mt-4">
          Reset Filters
        </Button>
      )}
    </div>
  );
}
