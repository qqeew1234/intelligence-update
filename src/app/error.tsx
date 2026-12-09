"use client";

import { ErrorFallback } from "@/components/ErrorFallback";
import { en } from "@/lib/i18n/dictionaries/en";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorFallback locale="en" dict={en} reset={reset} />;
}
