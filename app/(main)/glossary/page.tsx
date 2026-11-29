import type { Metadata, ResolvingMetadata } from "next";

import { getCatalog } from "@/lib/catalog";
import { SITE_NAME, canonicalPath, canonicalUrl } from "@/lib/site";

import { type GlossaryLessonRef, GlossaryView } from "./glossary-view";

const GLOSSARY_TITLE = "Glossary";
const GLOSSARY_DESCRIPTION =
  "Clear, non-sectarian definitions of key Qur'anic and ethical terms, linked to verified lessons.";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    title: GLOSSARY_TITLE,
    description: GLOSSARY_DESCRIPTION,
    alternates: { canonical: canonicalPath("/glossary") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${GLOSSARY_TITLE} · ${SITE_NAME}`,
      description: GLOSSARY_DESCRIPTION,
      url: canonicalUrl("/glossary"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${GLOSSARY_TITLE} · ${SITE_NAME}`,
      description: GLOSSARY_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

export default function GlossaryPage() {
  const catalog = getCatalog();
  const lessonLookup: Record<string, GlossaryLessonRef> = {};

  for (const l of catalog.lessons) {
    if (!l.isCheckpoint) {
      lessonLookup[l.slug] = { slug: l.slug, title: l.title, tier: l.tier };
    }
  }

  return <GlossaryView lessonLookup={lessonLookup} />;
}
