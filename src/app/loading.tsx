import { LoadingFallback } from "@/components/LoadingFallback";
import { en } from "@/lib/i18n/dictionaries/en";

export default function Loading() {
  return <LoadingFallback dict={en} />;
}
