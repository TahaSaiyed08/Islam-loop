import type { Metadata, ResolvingMetadata } from "next";
import Link from "next/link";

import { getCatalog } from "@/lib/catalog";
import { SITE_NAME, canonicalPath, canonicalUrl } from "@/lib/site";

const ABOUT_TITLE = "About";
const ABOUT_DESCRIPTION =
  "What The Roadmap is, its universal scholarly framing, how quotes are checked, and why it points you to a qualified teacher.";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    title: ABOUT_TITLE,
    description: ABOUT_DESCRIPTION,
    alternates: { canonical: canonicalPath("/about") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${ABOUT_TITLE} · ${SITE_NAME}`,
      description: ABOUT_DESCRIPTION,
      url: canonicalUrl("/about"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${ABOUT_TITLE} · ${SITE_NAME}`,
      description: ABOUT_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

export default function AboutPage() {
  const catalog = getCatalog();
  const tierCount = catalog.tiers.length;
  const visibleCount = catalog.lessons.length;
  const previewCount = catalog.lessons.filter(
    (l) => l.status === "PREVIEW"
  ).length;
  const approvedCount = catalog.lessons.filter(
    (l) => l.status === "APPROVED"
  ).length;
  const totalPlanned = catalog.tiers.reduce((sum, t) => sum + t.total, 0);
  const draftCount = totalPlanned - visibleCount;

  return (
    <div className="px-6 pb-10">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-bold leading-tight text-eel">
          About The Roadmap
        </h1>
        <div className="mt-6 space-y-5 text-lg text-eel">
          <p>
            The Roadmap is a free, ad-free, and login-free site for learning
            Islam through the Qur&apos;an and the teachings of the Prophet
            Muhammad and his family. It is designed with clarity and breadth so
            all Muslims and anyone who is curious can learn comfortably,
            whatever you already know.
          </p>
          <p>
            Lessons are short and structured across{" "}
            <strong>{tierCount} progressive tiers</strong> ({visibleCount}{" "}
            verified lessons live today—{previewCount} in Preview and{" "}
            {approvedCount} Approved—with {draftCount} additional Draft lessons
            hidden until their sources are verified). Each lesson rests on a
            primary quote from a named source, followed by focused questions. It
            is never run for profit.
          </p>

          <h2 className="pt-4 text-2xl font-bold text-eel">
            Universal scholarly framing
          </h2>
          <p>
            Every lesson aims for a calm, scholarly tone focused on shared
            foundations: revelation, devotion, ethics, accountability, prophetic
            character, social responsibility, and dialogue. Polemics and
            disputed questions are left aside so learners can study primary
            texts directly—whether starting on the{" "}
            <Link
              href="/learn"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Learn path
            </Link>
            , revisiting ideas in{" "}
            <Link
              href="/review"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Smart Review
            </Link>
            , or looking up terms in the{" "}
            <Link
              href="/glossary"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Glossary
            </Link>
            .
          </p>

          <h2 className="pt-4 text-2xl font-bold text-eel">
            How quotes are checked
          </h2>
          <p>
            Quotes are copied from the source, never written or reworded. A
            checker then looks each one up and requires an exact match. A lesson
            that fails the check stays hidden. One that passes is shown with a
            &ldquo;Preview — under review&rdquo; label until a person approves
            it. You can read more on the{" "}
            <Link
              href="/sources"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Sources
            </Link>{" "}
            page.
          </p>

          <section
            aria-labelledby="qualified-teacher-heading"
            className="rounded-xl border-2 border-sand-line bg-sand-soft p-5"
          >
            <h2
              id="qualified-teacher-heading"
              className="text-xl font-bold text-sand-ink"
            >
              What this site does not do
            </h2>
            <p className="mt-2 text-base leading-relaxed text-eel">
              It does not give rulings on how to practise. Lessons are about
              meaning, character, and understanding.{" "}
              <strong>For practice, learn from a qualified teacher.</strong>
            </p>
          </section>

          <h2 className="pt-4 text-2xl font-bold text-eel">Your progress</h2>
          <p>
            Progress, XP, daily goals, bookmarks, and your streak are saved in
            your own browser and nowhere else. You can adjust goals or clear
            them any time in{" "}
            <Link
              href="/settings"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Settings
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
