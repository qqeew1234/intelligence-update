import { getOfficialVendorHubs, SITE_URL } from "@/lib/seo";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

function toIsoDate(value: string | null | undefined): string {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export async function GET() {
  const [aiStore, hwStore] = await Promise.all([readStore("ai"), readStore("hardware")]);
  const aiLastMod = toIsoDate(aiStore.updates[0]?.publishedAt ?? aiStore.lastSyncedAt);
  const hwLastMod = toIsoDate(hwStore.updates[0]?.publishedAt ?? hwStore.lastSyncedAt);

  const entries: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    { loc: `${SITE_URL}/ai`, lastmod: aiLastMod, changefreq: "hourly", priority: "1.0" },
    { loc: `${SITE_URL}/compute`, lastmod: hwLastMod, changefreq: "hourly", priority: "0.9" },
  ];

  for (const hub of getOfficialVendorHubs("ai")) {
    const latest = aiStore.updates.find(
      (item) => item.track === "official" && item.vendor === hub.vendor
    );
    entries.push({
      loc: `${SITE_URL}${hub.path}`,
      lastmod: toIsoDate(latest?.publishedAt ?? aiStore.lastSyncedAt),
      changefreq: "hourly",
      priority: "0.8",
    });
  }

  for (const hub of getOfficialVendorHubs("hardware")) {
    const latest = hwStore.updates.find(
      (item) => item.track === "official" && item.vendor === hub.vendor
    );
    entries.push({
      loc: `${SITE_URL}${hub.path}`,
      lastmod: toIsoDate(latest?.publishedAt ?? hwStore.lastSyncedAt),
      changefreq: "hourly",
      priority: "0.8",
    });
  }

  const urlsXml = entries
    .map((entry) =>
      [
        "  <url>",
        `    <loc>${entry.loc}</loc>`,
        `    <lastmod>${entry.lastmod}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        "  </url>",
      ].join("\n")
    )
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlsXml,
    "</urlset>",
    "",
  ].join("\n");

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
