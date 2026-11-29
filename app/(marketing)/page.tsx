import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";

import { HeroIllustration } from "@/components/hero-illustration";
import { Button } from "@/components/ui/button";
import { getCatalog } from "@/lib/catalog";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  canonicalPath,
  canonicalUrl,
} from "@/lib/site";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    alternates: { canonical: canonicalPath("/") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
      url: canonicalUrl("/"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

// Ported from sanidhyy/duolingo-clone (MIT): illustration left, headline and two
// stacked full-width buttons right, followed by a concise scholarly overview.
export default function MarketingPage() {
  const catalog = getCatalog();
  const tierCount = catalog.tiers.length;
  const lessonCount = catalog.lessons.length;

  return (
    <div className="mx-auto flex w-full max-w-[988px] flex-1 flex-col items-center justify-center gap-10 px-4 py-8">
      <div className="flex w-full flex-col items-center justify-center gap-4 lg:flex-row lg:gap-8">
        <div className="relative mb-4 h-[220px] w-[220px] shrink-0 lg:mb-0 lg:h-[380px] lg:w-[380px]">
          <HeroIllustration className="size-full" />
        </div>

        <div className="flex flex-col items-center gap-y-7">
          <div className="space-y-3 text-center">
            <h1 className="max-w-[480px] text-2xl font-extrabold leading-tight text-eel lg:text-[32px]">
              Learn Islam through the Qur&apos;an and the teachings of the
              Prophet and his family.
            </h1>
            <p className="text-lg font-semibold text-wolf">
              Free, short lessons. Every quote sourced.
            </p>
          </div>

          <div className="flex w-full max-w-[330px] flex-col items-center gap-y-3">
            <Button size="lg" variant="secondary" className="w-full" asChild>
              <Link href="/placement" prefetch data-testid="cta-placement">
                Find my level
              </Link>
            </Button>

            <Button
              size="lg"
              variant="default"
              className="w-full text-primary"
              asChild
            >
              <Link href="/learn" prefetch data-testid="cta-start">
                Start from the beginning
              </Link>
            </Button>

            <p className="text-center text-sm font-semibold text-wolf">
              No account, no ads, nothing to buy.
            </p>
          </div>
        </div>
      </div>

      <section
        aria-label="Scholarly standards and curriculum overview"
        className="grid w-full grid-cols-1 gap-4 md:grid-cols-3"
      >
        <div className="rounded-2xl border-2 border-swan bg-card p-5">
          <h2 className="text-base font-extrabold text-eel">
            Universal &amp; clear
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-wolf">
            Balanced, accessible lessons grounded in the Qur&apos;an and the
            teachings of the Prophet and his family, written for all Muslims and
            curious readers.
          </p>
        </div>

        <div className="rounded-2xl border-2 border-swan bg-card p-5">
          <h2 className="text-base font-extrabold text-eel">
            {lessonCount} verified lessons across {tierCount} tiers
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-wolf">
            Every visible quote is matched word for word against its named
            source, paired with{" "}
            <Link
              href="/review"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Smart Review
            </Link>{" "}
            and a{" "}
            <Link
              href="/glossary"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Glossary
            </Link>
            .
          </p>
        </div>

        <div className="rounded-2xl border-2 border-swan bg-card p-5">
          <h2 className="text-base font-extrabold text-eel">
            Meaning, not rulings
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-wolf">
            Progress stays in your browser with no sign-up or fees. Lessons
            cover core meaning and character—for practice, learn from a
            qualified teacher.
          </p>
        </div>
      </section>
    </div>
  );
}
