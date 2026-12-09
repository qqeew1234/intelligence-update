import { NotFoundFallback } from "@/components/NotFoundFallback";
import { en } from "@/lib/i18n/dictionaries/en";

export default function NotFound() {
  return <NotFoundFallback locale="en" dict={en} />;
}
