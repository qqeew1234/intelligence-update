import Link from "next/link";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";

export function NotFoundFallback({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  const prefix = locale === "ko" ? "/ko" : "";
  return (
    <main className="mx-auto flex max-w-feed flex-col items-start px-4 pb-16 pt-10">
      <div className="surface-card w-full rounded-lg p-8">
        <h1 className="text-lg font-semibold tracking-tight text-ink">
          {dict.notFound.title}
        </h1>
        <p className="mt-2 text-sm text-ink-muted">{dict.notFound.body}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link
            href={`${prefix}/ai`}
            className="inline-flex min-h-11 items-center rounded-md bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-strong sm:min-h-9"
          >
            {dict.notFound.goAiFeed}
          </Link>
          <Link
            href={`${prefix}/compute`}
            className="inline-flex min-h-11 items-center rounded-md bg-surface-subtle px-3 text-xs font-semibold text-ink ring-1 ring-line transition-colors hover:bg-line/50 sm:min-h-9"
          >
            {dict.notFound.goComputeFeed}
          </Link>
        </div>
      </div>
    </main>
  );
}
