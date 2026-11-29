"use client";

import { useMemo, useState } from "react";

import { Search, X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_TERMS,
  type GlossaryCategory,
} from "@/lib/glossary";
import { cn } from "@/lib/utils";

export type GlossaryLessonRef = {
  slug: string;
  title: string;
  tier: number;
};

function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ʿʾ'’]/g, "")
    .toLowerCase()
    .trim();
}

export function GlossaryView({
  lessonLookup,
}: {
  lessonLookup: Record<string, GlossaryLessonRef>;
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<
    GlossaryCategory | "All"
  >("All");

  const filtered = useMemo(() => {
    const q = normalizeSearch(query);
    return GLOSSARY_TERMS.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeSearch(item.term).includes(q) ||
        normalizeSearch(item.transliteration).includes(q) ||
        normalizeSearch(item.definition).includes(q) ||
        normalizeSearch(item.category).includes(q) ||
        (item.arabicOptional?.includes(query.trim()) ?? false)
      );
    });
  }, [query, selectedCategory]);

  return (
    <div className="px-4 pb-10 sm:px-6" data-testid="glossary-page">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2">
          <h1 className="text-4xl font-bold leading-tight text-eel">
            Glossary
          </h1>
          <p className="text-lg text-wolf">
            Clear, non-sectarian definitions of key Qur&apos;anic and ethical
            terms, linked directly to verified lessons.
          </p>
          <p className="text-sm font-semibold text-wolf">
            For practical rulings and worship methods, learn from a qualified
            teacher.
          </p>
        </header>

        <div className="space-y-3">
          <div className="relative">
            <label htmlFor="glossary-search" className="sr-only">
              Search glossary terms
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-wolf"
            />
            <input
              id="glossary-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search terms (e.g. Tawhid, Salah, Ihsan)…"
              data-testid="glossary-search"
              className="min-h-11 w-full rounded-xl border-2 border-swan bg-card pl-10 pr-11 text-base text-eel placeholder:text-wolf"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-lg text-wolf hover:text-eel"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by category"
          >
            {(["All", ...GLOSSARY_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(cat)}
                  data-testid={`glossary-cat-${cat === "All" ? "all" : cat}`}
                  className={cn(
                    "min-h-11 rounded-xl border-2 px-3.5 py-2 text-sm font-extrabold transition-[border-color]",
                    active
                      ? "border-brand-line bg-brand-soft text-primary"
                      : "border-swan bg-card text-wolf hover:bg-polar hover:text-eel"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <p
            aria-live="polite"
            className="text-sm font-semibold text-wolf"
            data-testid="glossary-count"
          >
            Showing {filtered.length} of {GLOSSARY_TERMS.length} terms
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="space-y-3 rounded-2xl border-2 border-swan bg-card p-6 text-center">
            <p className="text-lg font-extrabold text-eel">
              No glossary terms match your search
            </p>
            <p className="text-sm text-wolf">
              Try a simpler spelling or reset the category filter.
            </p>
            <Button
              type="button"
              variant="secondaryOutline"
              className="min-h-11"
              onClick={() => {
                setQuery("");
                setSelectedCategory("All");
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {filtered.map((item) => {
              const linked = item.relatedSlugs
                .map((slug) => lessonLookup[slug])
                .filter(Boolean);
              const showTranslit =
                item.transliteration.toLowerCase() !== item.term.toLowerCase();

              return (
                <li
                  key={item.id}
                  data-testid={`glossary-term-${item.id}`}
                  className="rounded-2xl border-2 border-swan bg-card p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h2 className="text-2xl font-extrabold text-eel">
                        {item.term}
                      </h2>
                      {showTranslit && (
                        <span className="text-base font-semibold text-wolf">
                          ({item.transliteration})
                        </span>
                      )}
                      {item.arabicOptional && (
                        <span
                          lang="ar"
                          dir="rtl"
                          className="text-lg font-bold text-primary"
                        >
                          {item.arabicOptional}
                        </span>
                      )}
                    </div>
                    <span className="rounded-lg border border-brand-line bg-brand-soft px-2.5 py-1 text-xs font-extrabold text-primary">
                      {item.category}
                    </span>
                  </div>

                  <p className="mt-3 text-base leading-relaxed text-eel">
                    {item.definition}
                  </p>

                  {item.note && (
                    <p
                      data-testid={`glossary-note-${item.id}`}
                      className="mt-3 rounded-xl border border-sand-line bg-sand-soft px-3.5 py-2.5 text-sm font-semibold text-sand-ink"
                    >
                      {item.note}
                    </p>
                  )}

                  {linked.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {linked.map((l) => (
                        <Link
                          key={l.slug}
                          href={`/lesson/${l.slug}`}
                          className="inline-flex min-h-11 items-center rounded-xl border-2 border-swan bg-polar px-3 py-1.5 text-sm font-bold text-primary transition-[border-color] hover:border-brand-line hover:bg-brand-soft"
                        >
                          Lesson {l.slug}: {l.title}
                        </Link>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
