import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UpdateFeedClient } from "@/components/UpdateFeedClient";
import { APP_BUILD_ID } from "@/lib/build-info";
import {
  buildCollectionJsonLd,
  findVendorHubBySlug,
  OG_IMAGE_ALT,
  OG_IMAGE_PATH,
  selectJsonLdItems,
  serializeJsonLd,
} from "@/lib/seo";
import { getSourcesByDomain } from "@/lib/sources";
import { readStore } from "@/lib/storage";
import { getRumorEvaluatorInfo } from "@/lib/summarizer";

export const dynamic = "force-dynamic";

interface VendorPageProps {
  params: Promise<{ vendor: string }>;
}

export async function generateMetadata({ params }: VendorPageProps): Promise<Metadata> {
  const { vendor: slug } = await params;
  const hub = findVendorHubBySlug("hardware", slug);
  if (!hub) {
    return {
      title: "Not Found · Pulse",
      robots: { index: false, follow: false },
    };
  }

  const title = `${hub.vendor} Updates · Pulse`;
  return {
    title,
    description: hub.description,
    alternates: {
      canonical: hub.path,
    },
    openGraph: {
      type: "website",
      url: hub.path,
      title,
      description: hub.description,
      images: [{ url: OG_IMAGE_PATH, width: 1200, height: 630, alt: OG_IMAGE_ALT }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: hub.description,
      images: [OG_IMAGE_PATH],
    },
  };
}

export default async function ComputeVendorPage({ params }: VendorPageProps) {
  const { vendor: slug } = await params;
  const hub = findVendorHubBySlug("hardware", slug);
  if (!hub) {
    notFound();
  }

  const [store, evaluator] = await Promise.all([
    readStore("hardware"),
    getRumorEvaluatorInfo(),
  ]);
  const vendorUpdates = store.updates.filter(
    (item) => item.track === "official" && item.vendor === hub.vendor
  );
  const jsonLd = serializeJsonLd(
    buildCollectionJsonLd({
      name: `${hub.vendor} Updates · Pulse`,
      description: hub.description,
      path: hub.path,
      items: selectJsonLdItems(vendorUpdates),
      breadcrumbs: [
        { name: "Compute", path: "/compute" },
        { name: hub.vendor, path: hub.path },
      ],
    })
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <UpdateFeedClient
        key={`compute-${hub.slug}`}
        domain="hardware"
        initialVendor={hub.vendor}
        initialUpdates={store.updates}
        initialLastSyncedAt={store.lastSyncedAt}
        initialSyncLogs={store.syncLogs}
        sources={getSourcesByDomain("hardware")}
        evaluator={evaluator}
        initialBuildId={APP_BUILD_ID}
      />
    </>
  );
}
