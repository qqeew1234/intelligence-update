import { getSourcesByDomain } from "./sources";
import type { Domain, UpdateItem } from "./types";

export const SITE_URL = "https://pulse.yunyun.page";
export const SITE_NAME = "Pulse";
export const OG_IMAGE_PATH = "/og-image.png?v=1";
export const OG_IMAGE_ALT = "Pulse — Real-time AI & Compute Release Tracker";

export interface VendorHubInfo {
  vendor: string;
  slug: string;
  domain: Domain;
  routePrefix: "/ai" | "/compute";
  path: string;
  sourceNames: string[];
  description: string;
}

export function slugifyVendor(vendor: string): string {
  return vendor
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function getDomainRoutePrefix(domain: Domain): "/ai" | "/compute" {
  return domain === "hardware" ? "/compute" : "/ai";
}

export function getOfficialVendorHubs(domain: Domain): VendorHubInfo[] {
  const sources = getSourcesByDomain(domain).filter(
    (s) => s.enabled && s.track === "official"
  );
  const routePrefix = getDomainRoutePrefix(domain);
  const grouped = new Map<string, string[]>();

  for (const src of sources) {
    const existing = grouped.get(src.vendor);
    if (existing) {
      existing.push(src.name);
    } else {
      grouped.set(src.vendor, [src.name]);
    }
  }

  const domainLabel = domain === "hardware" ? "Compute & AI silicon" : "AI";

  return Array.from(grouped.entries()).map(([vendor, sourceNames]) => {
    const slug = slugifyVendor(vendor);
    const sourceList = sourceNames.join(", ");
    return {
      vendor,
      slug,
      domain,
      routePrefix,
      path: `${routePrefix}/${slug}`,
      sourceNames,
      description: `Official ${vendor} ${domainLabel} releases, SDK updates, and changelogs (${sourceList}) tracked in real time on Pulse.`,
    };
  });
}

export function findVendorHubBySlug(domain: Domain, slug: string): VendorHubInfo | null {
  const normalized = slug.trim().toLowerCase();
  return getOfficialVendorHubs(domain).find((hub) => hub.slug === normalized) ?? null;
}

export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description:
      "Signal-first tracker for official AI & Compute releases, SDK updates, and Gemini-evaluated industry signals.",
  };
}

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

export function buildCollectionJsonLd(params: {
  name: string;
  description: string;
  path: string;
  items: UpdateItem[];
  breadcrumbs?: BreadcrumbEntry[];
}) {
  const fullUrl = `${SITE_URL}${params.path}`;
  const listItems = params.items.slice(0, 20).map((item, idx) => ({
    "@type": "ListItem",
    position: idx + 1,
    url: item.url,
    name: item.headline || item.title,
  }));

  const collection: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: params.name,
    description: params.description,
    url: fullUrl,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: SITE_URL,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: listItems.length,
      itemListElement: listItems,
    },
  };

  if (params.breadcrumbs && params.breadcrumbs.length > 0) {
    collection.breadcrumb = {
      "@type": "BreadcrumbList",
      itemListElement: params.breadcrumbs.map((crumb, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: crumb.name,
        item: `${SITE_URL}${crumb.path}`,
      })),
    };
  }

  return collection;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toRfc2822(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return new Date().toUTCString();
  const parsed = new Date(isoOrDate);
  return Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString();
}

export function buildRssXml(params: {
  title: string;
  description: string;
  sitePath: string;
  feedPath: string;
  items: UpdateItem[];
  lastBuildDate?: string | null;
}): string {
  const channelLink = `${SITE_URL}${params.sitePath}`;
  const feedUrl = `${SITE_URL}${params.feedPath}`;
  const recent = params.items.slice(0, 50);

  const itemsXml = recent
    .map((item) => {
      const title = escapeXml(`[${item.vendor}] ${item.headline || item.title}`);
      const link = escapeXml(item.url);
      const guid = escapeXml(item.id || item.url);
      const pubDate = toRfc2822(item.publishedAt);
      const summaryText =
        item.summary && item.summary.length > 0
          ? item.summary.join(" ")
          : item.title;
      const description = escapeXml(summaryText);
      const category = escapeXml(item.track === "official" ? "Official" : "Signals");
      return [
        "    <item>",
        `      <title>${title}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="false">${guid}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <category>${category}</category>`,
        `      <description>${description}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(params.title)}</title>`,
    `    <link>${escapeXml(channelLink)}</link>`,
    `    <description>${escapeXml(params.description)}</description>`,
    "    <language>en-us</language>",
    `    <lastBuildDate>${toRfc2822(params.lastBuildDate ?? recent[0]?.publishedAt)}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    itemsXml,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
