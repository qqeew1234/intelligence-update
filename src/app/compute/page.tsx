import type { Metadata } from "next";
import { UpdateFeedClient } from "@/components/UpdateFeedClient";
import { APP_BUILD_ID } from "@/lib/build-info";
import {
  buildCollectionJsonLd,
  buildWebsiteJsonLd,
  OG_IMAGE_ALT,
  OG_IMAGE_PATH,
  selectJsonLdItems,
  serializeJsonLd,
} from "@/lib/seo";
import { getSourcesByDomain } from "@/lib/sources";
import { readStore } from "@/lib/storage";
import { getRumorEvaluatorInfo } from "@/lib/summarizer";

const PAGE_TITLE = "Pulse · Compute & AI Silicon";
const PAGE_DESCRIPTION =
  "Official GPU, AI silicon, Apple Silicon, local LLM compute runtimes (NVIDIA, AMD, Apple MLX, Intel OpenVINO, SGLang) and Gemini-evaluated compute signals.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: "/compute",
  },
  openGraph: {
    type: "website",
    url: "/compute",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [{ url: OG_IMAGE_PATH, width: 1200, height: 630, alt: OG_IMAGE_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [OG_IMAGE_PATH],
  },
};

export const dynamic = "force-dynamic";

export default async function ComputePage() {
  const [store, evaluator] = await Promise.all([
    readStore("hardware"),
    getRumorEvaluatorInfo(),
  ]);
  const jsonLd = serializeJsonLd([
    buildWebsiteJsonLd(),
    buildCollectionJsonLd({
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      path: "/compute",
      items: selectJsonLdItems(store.updates),
    }),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <UpdateFeedClient
        key="compute"
        domain="hardware"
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
