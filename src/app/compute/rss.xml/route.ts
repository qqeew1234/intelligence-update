import { buildRssXml } from "@/lib/seo";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await readStore("hardware");
  const xml = buildRssXml({
    title: "Pulse · Compute & AI Silicon",
    description:
      "Real-time official GPU, AI silicon, Apple Silicon, local LLM compute runtimes and signals on Pulse.",
    sitePath: "/compute",
    feedPath: "/compute/rss.xml",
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
