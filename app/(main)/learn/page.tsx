import type { Metadata, ResolvingMetadata } from "next";

import { getCatalog } from "@/lib/catalog";
import type { PlayableLesson } from "@/lib/content";
import { SITE_NAME, canonicalPath, canonicalUrl } from "@/lib/site";

import { LearnView, type LearnTier } from "./learn-view";

const LEARN_TITLE = "Learn";
const LEARN_DESCRIPTION =
  "The full path: fourteen tiers of short, sourced lessons on the Qur'an and the Prophet's family.";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    title: LEARN_TITLE,
    description: LEARN_DESCRIPTION,
    alternates: { canonical: canonicalPath("/learn") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${LEARN_TITLE} · ${SITE_NAME}`,
      description: LEARN_DESCRIPTION,
      url: canonicalUrl("/learn"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${LEARN_TITLE} · ${SITE_NAME}`,
      description: LEARN_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

export default function LearnPage() {
  const catalog = getCatalog();
  const tiers: LearnTier[] = catalog.tiers.map((t) => ({
    tier: t.tier,
    name: t.name,
    total: t.total,
    units: t.units.map((u) => ({
      unit: u.unit,
      name: u.name,
      lessons: u.lessons.map((l) => ({
        slug: l.slug,
        title: l.title,
        isCheckpoint: l.isCheckpoint,
        status: l.status as "PREVIEW" | "APPROVED",
      })),
    })),
  }));

  const reviewLessons: PlayableLesson[] = catalog.lessons
    .filter((l) => !l.isCheckpoint && l.mechanic !== "boss_checkpoint")
    .map((l) => ({
      ...l,
      questions: [],
      hook: undefined,
      summary: undefined,
      familyNote: undefined,
      candidates: undefined,
    }));

  return <LearnView tiers={tiers} reviewLessons={reviewLessons} />;
}
