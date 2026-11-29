import type { Metadata, ResolvingMetadata } from "next";

import { getCatalog } from "@/lib/catalog";
import type { PlayableLesson } from "@/lib/content";
import { SITE_NAME, canonicalPath, canonicalUrl } from "@/lib/site";

import { ReviewView } from "./review-view";

const REVIEW_TITLE = "Review";
const REVIEW_DESCRIPTION =
  "Practise due and missed questions with spaced repetition, and revisit your saved quotes.";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    title: REVIEW_TITLE,
    description: REVIEW_DESCRIPTION,
    alternates: { canonical: canonicalPath("/review") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${REVIEW_TITLE} · ${SITE_NAME}`,
      description: REVIEW_DESCRIPTION,
      url: canonicalUrl("/review"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${REVIEW_TITLE} · ${SITE_NAME}`,
      description: REVIEW_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

export default function ReviewPage() {
  const catalog = getCatalog();
  const lessons: PlayableLesson[] = catalog.lessons;
  const tierNames: Record<number, string> = Object.fromEntries(
    catalog.tiers.map((t) => [t.tier, t.name])
  );

  return <ReviewView lessons={lessons} tierNames={tierNames} />;
}
