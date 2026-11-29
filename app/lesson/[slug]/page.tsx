import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";

import { getCatalog } from "@/lib/catalog";
import { SITE_NAME, canonicalPath, canonicalUrl } from "@/lib/site";

import { Quiz } from "../quiz";

export const dynamicParams = false;

export function generateStaticParams() {
  return getCatalog().lessons.map((l) => ({ slug: l.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getCatalog().bySlug.get(slug);
  if (!lesson) return {};
  const parentMeta = await parent;
  const title = `${lesson.title} (Lesson ${lesson.slug})`;
  const route = `/lesson/${lesson.slug}`;
  return {
    title,
    description: lesson.objective,
    alternates: { canonical: canonicalPath(route) },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: `${title} · ${SITE_NAME}`,
      description: lesson.objective,
      url: canonicalUrl(route),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · ${SITE_NAME}`,
      description: lesson.objective,
      images: parentMeta.twitter?.images,
    },
  };
}

export default async function LessonPage({ params }: Props) {
  const { slug } = await params;
  const catalog = getCatalog();
  const lesson = catalog.bySlug.get(slug);
  if (!lesson) notFound();

  const idx = catalog.lessons.findIndex((l) => l.slug === slug);
  const nextSlug = catalog.lessons[idx + 1]?.slug ?? null;
  const tier = catalog.tiers.find((t) => t.tier === lesson.tier);
  const tierName = `Tier ${lesson.tier} · ${tier?.name ?? ""}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lesson.title,
    description: lesson.objective,
    url: canonicalUrl(`/lesson/${lesson.slug}`),
    learningResourceType: "Lesson",
    educationalLevel: tierName,
    inLanguage: "en",
    isAccessibleForFree: true,
    isPartOf: {
      "@type": "Course",
      name: SITE_NAME,
      url: canonicalUrl("/"),
      provider: { "@type": "Organization", name: SITE_NAME },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Quiz lesson={lesson} nextSlug={nextSlug} tierName={tierName} />
    </>
  );
}
