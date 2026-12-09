import { NotFoundFallback } from "@/components/NotFoundFallback";
import { ko } from "@/lib/i18n/dictionaries/ko";

export default function NotFoundKo() {
  return <NotFoundFallback locale="ko" dict={ko} />;
}
