import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FeedPageShell } from "@/components/FeedPageShell";
import { buildVendorMetadata, findVendorHubBySlug } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface VendorPageProps {
  params: Promise<{ vendor: string }>;
}

export async function generateMetadata({ params }: VendorPageProps): Promise<Metadata> {
  const { vendor: slug } = await params;
  return buildVendorMetadata(findVendorHubBySlug("hardware", slug));
}

export default async function ComputeVendorPage({ params }: VendorPageProps) {
  const { vendor: slug } = await params;
  const hub = findVendorHubBySlug("hardware", slug);
  if (!hub) {
    notFound();
  }
  return (
    <FeedPageShell
      domain="hardware"
      clientKey={`compute-${hub.slug}`}
      hub={hub}
    />
  );
}
