import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { getVendorHomepage, type VendorHubInfo } from "@/lib/vendors";
import { SectionLabel, chipClasses, cn } from "./ui";
import type { Domain } from "@/lib/types";

export function FeedFooter({
  domain,
  vendorHubs,
}: {
  domain: Domain;
  vendorHubs: VendorHubInfo[];
}) {
  return (
    <footer className="mx-auto mt-8 max-w-feed px-4 pb-6">
      <div className="surface-card rounded-md px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionLabel>
            {domain === "hardware" ? "Compute Vendor Sites" : "AI Vendor Sites"}
          </SectionLabel>
          <div className="flex flex-wrap items-center gap-x-3 text-[11px] font-medium text-ink-subtle">
            <Link
              href="/ai"
              className="inline-flex min-h-10 items-center transition-colors hover:text-ink sm:min-h-8"
            >
              AI Feed
            </Link>
            <Link
              href="/compute"
              className="inline-flex min-h-10 items-center transition-colors hover:text-ink sm:min-h-8"
            >
              Compute Feed
            </Link>
            <a
              href="/ai/rss.xml"
              className="inline-flex min-h-10 items-center transition-colors hover:text-ink sm:min-h-8"
            >
              AI RSS
            </a>
            <a
              href="/compute/rss.xml"
              className="inline-flex min-h-10 items-center transition-colors hover:text-ink sm:min-h-8"
            >
              Compute RSS
            </a>
            <a
              href="/sitemap.xml"
              className="inline-flex min-h-10 items-center transition-colors hover:text-ink sm:min-h-8"
            >
              Sitemap
            </a>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {vendorHubs.map((hub) => {
            const homepage = getVendorHomepage(hub.vendor);
            if (!homepage) return null;
            return (
              <a
                key={hub.slug}
                href={homepage}
                target="_blank"
                rel="noopener noreferrer"
                translate="no"
                title={`${hub.vendor} homepage (opens in a new tab)`}
                className={cn(
                  chipClasses(false),
                  "inline-flex items-center gap-1 whitespace-nowrap px-3 text-[11px]"
                )}
              >
                {hub.vendor}
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
