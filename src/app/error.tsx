"use client";

import Link from "next/link";
import { Button } from "@/components/ui";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex max-w-feed flex-col items-start px-4 pb-16 pt-10">
      <div role="alert" className="surface-card w-full rounded-lg p-8">
        <h1 className="text-lg font-semibold tracking-tight text-ink">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          The feed could not be loaded. Your saved filters and preferences are
          intact — try again, or head back to the AI feed.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={reset}>
            Try again
          </Button>
          <Link
            href="/ai"
            className="inline-flex min-h-11 items-center rounded-md bg-surface-subtle px-3 text-xs font-semibold text-ink ring-1 ring-line transition-colors hover:bg-line/50 sm:min-h-9"
          >
            Go to AI feed
          </Link>
        </div>
      </div>
    </main>
  );
}
