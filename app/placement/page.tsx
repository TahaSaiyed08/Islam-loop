import type { Metadata, ResolvingMetadata } from "next";

import { getCatalog } from "@/lib/catalog";
import { maxCatalogTier } from "@/lib/placement";
import { SITE_NAME, canonicalPath, canonicalUrl } from "@/lib/site";

import { PlacementQuiz } from "./placement-quiz";

const PLACEMENT_TITLE = "Find my level";
const PLACEMENT_DESCRIPTION =
  "A short placement quiz that suggests which tier to start at.";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    title: PLACEMENT_TITLE,
    description: PLACEMENT_DESCRIPTION,
    alternates: { canonical: canonicalPath("/placement") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${PLACEMENT_TITLE} · ${SITE_NAME}`,
      description: PLACEMENT_DESCRIPTION,
      url: canonicalUrl("/placement"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${PLACEMENT_TITLE} · ${SITE_NAME}`,
      description: PLACEMENT_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

export default function PlacementPage() {
  const catalog = getCatalog();
  const maxTier = maxCatalogTier(catalog.tiers);
  const tierNames = Object.fromEntries(
    catalog.tiers.map((t) => [t.tier, t.name])
  );
  return (
    <PlacementQuiz
      questions={catalog.placement}
      tierNames={tierNames}
      maxTier={maxTier}
    />
  );
}
