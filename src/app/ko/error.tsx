"use client";

import { ErrorFallback } from "@/components/ErrorFallback";
import { ko } from "@/lib/i18n/dictionaries/ko";

export default function ErrorPageKo({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorFallback locale="ko" dict={ko} reset={reset} />;
}
