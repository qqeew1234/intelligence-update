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

const PAGE_TITLE = "Pulse · AI Releases & Signals";
const PAGE_DESCRIPTION =
  "Signal-first tracker for official AI releases, SDK updates, and Gemini-evaluated industry signals from OpenAI, Anthropic, Google, Cursor, Ollama, and more.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: "/ai",
  },
  openGraph: {
    type: "website",
    url: "/ai",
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

export default async function AiPage() {
  const [store, evaluator] = await Promise.all([readStore("ai"), getRumorEvaluatorInfo()]);
  const jsonLd = serializeJsonLd([
    buildWebsiteJsonLd(),
    buildCollectionJsonLd({
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      path: "/ai",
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
        key="ai"
        domain="ai"
        initialUpdates={store.updates}
        initialLastSyncedAt={store.lastSyncedAt}
        initialSyncLogs={store.syncLogs}
        sources={getSourcesByDomain("ai")}
        evaluator={evaluator}
        initialBuildId={APP_BUILD_ID}
      />
    </>
  );
}
