import type { Domain, SourceConfig } from "./types";

/**
 * Client-safe vendor hub helpers.
 *
 * Unlike `./seo`, this module never imports the source catalogue, so client
 * components can derive vendor hubs from the `sources` prop instead of
 * bundling the full `SOURCES` config.
 */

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

export function buildVendorHubs(sources: SourceConfig[], domain: Domain): VendorHubInfo[] {
  const routePrefix = getDomainRoutePrefix(domain);
  const grouped = new Map<string, string[]>();

  for (const src of sources) {
    if (!src.enabled || src.track !== "official") continue;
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

export function findVendorHub(
  sources: SourceConfig[],
  domain: Domain,
  slug: string
): VendorHubInfo | null {
  const normalized = slug.trim().toLowerCase();
  return buildVendorHubs(sources, domain).find((hub) => hub.slug === normalized) ?? null;
}