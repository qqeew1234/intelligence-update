import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function HomeRedirectPage() {
  const cookieHeader = (await headers()).get("cookie") ?? "";
  const preferred = /(?:^|;\s*)pulse-lang=([^;]*)/.exec(cookieHeader)?.[1];
  redirect(preferred === "ko" ? "/ko/ai" : "/ai");
}
