import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-feed flex-col items-start px-4 pb-16 pt-10">
      <div className="surface-card w-full rounded-lg p-8">
        <h1 className="text-lg font-semibold tracking-tight text-ink">
          Page not found
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          This vendor hub or page does not exist. Browse the latest official
          releases and signals instead.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link
            href="/ai"
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong sm:min-h-9"
          >
            Go to AI feed
          </Link>
          <Link
            href="/compute"
            className="inline-flex min-h-11 items-center rounded-md bg-surface-subtle px-3 text-xs font-semibold text-ink ring-1 ring-line transition-colors hover:bg-line/50 sm:min-h-9"
          >
            Go to Compute feed
          </Link>
        </div>
      </div>
    </main>
  );
}
