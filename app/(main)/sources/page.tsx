import type { Metadata, ResolvingMetadata } from "next";

import { getCatalog } from "@/lib/catalog";
import {
  BASE_REPO_URL,
  SITE_NAME,
  canonicalPath,
  canonicalUrl,
} from "@/lib/site";

const SOURCES_TITLE = "Sources";
const SOURCES_DESCRIPTION =
  "The six sources used on The Roadmap, with verification status, authors, translators, links, and licence notes.";

export async function generateMetadata(
  _props: Record<string, never>,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const parentMeta = await parent;
  return {
    title: SOURCES_TITLE,
    description: SOURCES_DESCRIPTION,
    alternates: { canonical: canonicalPath("/sources") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: `${SOURCES_TITLE} · ${SITE_NAME}`,
      description: SOURCES_DESCRIPTION,
      url: canonicalUrl("/sources"),
      images: parentMeta.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${SOURCES_TITLE} · ${SITE_NAME}`,
      description: SOURCES_DESCRIPTION,
      images: parentMeta.twitter?.images,
    },
  };
}

type Src = {
  name: string;
  by: string;
  note: string;
  verifiedLive: boolean;
  links: { label: string; href: string }[];
};

const SOURCES: Src[] = [
  {
    name: "The Qur'an",
    by: "Qara'i translation, via Tanzil (Ali Quli Qara'i English translation).",
    note: "Verses are copied verbatim from the Qara'i translation file and verified word for word against it. Arabic text is not shown in this version.",
    verifiedLive: true,
    links: [{ label: "tanzil.net", href: "https://tanzil.net" }],
  },
  {
    name: "Nahj al-Balagha",
    by: "Compiled by al-Sharif al-Radi, translated by Sayed Ali Reza (Al-Islam.org edition, 480 sayings).",
    note: "Numbering follows this edition. Authored lessons using this text remain hidden as DRAFT until each exact source page is verified verbatim.",
    verifiedLive: false,
    links: [
      {
        label: "Sermons",
        href: "https://www.al-islam.org/nahjul-balagha-part-1-sermons",
      },
      {
        label: "Letters and sayings",
        href: "https://www.al-islam.org/nahjul-balagha-part-2-letters-and-sayings",
      },
    ],
  },
  {
    name: "Al-Sahifa al-Sajjadiyya",
    by: "Imam Ali ibn al-Husayn Zayn al-Abidin (Al-Islam.org edition).",
    note: "Each supplication's number and title are confirmed on its page before it is quoted. Planned lessons remain hidden as DRAFT until verified.",
    verifiedLive: false,
    links: [{ label: "al-islam.org", href: "https://www.al-islam.org" }],
  },
  {
    name: "Al-Mizan: An Exegesis of the Qur'an, Vol. 1",
    by: "Allamah Tabataba'i, translated by Sayyid Sa'eed Akhtar Rizvi (WOFIS).",
    note: "Quoted in the translator's wording as printed. Authored lessons remain hidden as DRAFT until their source pages are verified verbatim.",
    verifiedLive: false,
    links: [
      {
        label: "Al-Mizan Vol. 1",
        href: "https://www.al-islam.org/al-mizan-exegesis-quran-volume-1-sayyid-muhammad-husayn-tabatabai",
      },
    ],
  },
  {
    name: "The Message",
    by: "Ja'far Subhani (Islamic Seminary Publications). The translator is not credited on Al-Islam.org.",
    note: "Only chapters read in full are used. Authored lessons remain hidden as DRAFT until their exact source pages are verified verbatim.",
    verifiedLive: false,
    links: [
      {
        label: "The Message",
        href: "https://www.al-islam.org/message-jafar-subhani",
      },
    ],
  },
  {
    name: "Maqtal al-Husayn",
    by: "Abd al-Razzaq al-Muqarram, translated by Yasin T. al-Jibouri.",
    note: "Planned for Tier 7 only where the author cites a classical source. Entries remain hidden as DRAFT until verified verbatim.",
    verifiedLive: false,
    links: [{ label: "al-islam.org", href: "https://www.al-islam.org" }],
  },
];

export default function SourcesPage() {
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
  const checkpointCount = catalog.lessons.filter((l) => l.isCheckpoint).length;
  const siteOnlyCount = catalog.lessons.filter((l) => l.siteOnly).length;
  const quranCount = visibleCount - checkpointCount - siteOnlyCount;

  return (
    <div className="px-6 pb-10">
      <div className="max-w-3xl">
        <h1 className="text-4xl font-bold leading-tight text-eel">Sources</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Nothing else is quoted. Every quote on a lesson shows its book, its
          place in the book, its translator, and a link to the full text.
        </p>

        <section
          aria-label="Verification status summary"
          className="mt-6 rounded-xl border-2 border-brand-line bg-brand-soft p-5"
        >
          <h2 className="text-lg font-bold text-primary">
            Current verification status
          </h2>
          <p className="mt-2 text-base leading-relaxed text-eel">
            Today, <strong>{visibleCount} lessons</strong> across{" "}
            <strong>{tierCount} tiers</strong> are live on the site (
            <strong>{previewCount}</strong> marked &ldquo;Preview — under
            review&rdquo;, <strong>{approvedCount}</strong> marked{" "}
            <code>APPROVED</code>): <strong>{quranCount}</strong> verified
            verbatim against the Qur&apos;an (Qara&apos;i translation, via
            Tanzil), <strong>{checkpointCount}</strong> tier checkpoints, and{" "}
            <strong>{siteOnlyCount}</strong> site-methodology lesson (
            <code>9.4.2</code>).
          </p>
          <p className="mt-2 text-base leading-relaxed text-eel">
            Another <strong>{draftCount} lessons</strong> (out of{" "}
            <strong>{totalPlanned}</strong> planned) are hidden as{" "}
            <code>DRAFT</code>. They include authored and planned lessons from
            the five Al-Islam.org works below, which remain hidden until each
            exact source page is manually verified word for word (Al-Islam.org
            blocks automated readers).
          </p>
        </section>

        <ul className="mt-8 space-y-5">
          {SOURCES.map((s) => (
            <li
              key={s.name}
              className="rounded-xl border-2 border-swan bg-card p-6"
              data-testid="source-entry"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-eel">{s.name}</h2>
                {s.verifiedLive ? (
                  <span className="rounded-full border border-brand-line bg-brand-soft px-3 py-1 text-xs font-bold text-primary">
                    Live · {visibleCount} PREVIEW lessons ({tierCount} tiers)
                  </span>
                ) : (
                  <span className="rounded-full border border-sand-line bg-sand-soft px-3 py-1 text-xs font-bold text-sand-ink">
                    Awaiting verification · Lessons hidden (DRAFT)
                  </span>
                )}
              </div>
              <p className="mt-2 text-eel">{s.by}</p>
              <p className="mt-2 text-muted-foreground">{s.note}</p>
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {s.links.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center font-semibold text-primary underline underline-offset-4"
                  >
                    {l.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ))}
              </p>
            </li>
          ))}
        </ul>

        <h2 className="mt-14 text-2xl font-bold text-eel">
          How quotes are checked
        </h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-lg text-eel">
          <li>
            Quotes are copied from the source page, or from the Qara&apos;i file
            for Qur&apos;an verses. They are never reworded.
          </li>
          <li>
            A checker looks each quote up. It must match word for word. Only
            spacing, curly versus straight quotation marks, and non-breaking
            spaces are ignored.
          </li>
          <li>A lesson that fails or cannot be fetched stays hidden.</li>
          <li>
            A lesson that passes is shown with a &ldquo;Preview — under
            review&rdquo; label until a person reviews it and approves it.
          </li>
        </ol>

        <h2 className="mt-14 text-2xl font-bold text-eel">Licences</h2>
        <ul className="mt-4 list-disc space-y-2 pl-6 text-lg text-eel">
          <li>
            This site stays free, ad-free, and login-free. Lessons focus on
            understanding and character rather than legal rulings—for practice,
            learn from a qualified teacher.
          </li>
          <li>
            Al-Islam.org content is used for non-commercial purposes, with the
            permission of its copyright holders.
          </li>
          <li>
            Tanzil&apos;s Qur&apos;an text (Qara&apos;i translation, via{" "}
            <a
              href="https://tanzil.net"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-4"
            >
              tanzil.net
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            ) is licensed under CC BY 3.0 and may not be changed. Its
            translations are licensed for non-commercial use only.
          </li>
          <li>
            The site code is MIT licensed and based on{" "}
            <a
              href={BASE_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-4"
            >
              sanidhyy/duolingo-clone
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            .
          </li>
        </ul>
      </div>
    </div>
  );
}
