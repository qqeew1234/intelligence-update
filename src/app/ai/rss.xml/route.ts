import { buildRssXml } from "@/lib/seo";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await readStore("ai");
  const xml = buildRssXml({
    title: "Pulse · AI Releases & Signals",
    description:
      "Real-time official AI releases, SDK updates, and Gemini-evaluated industry signals on Pulse.",
    sitePath: "/ai",
    feedPath: "/ai/rss.xml",
    items: store.updates,
    lastBuildDate: store.lastSyncedAt,
  });

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
