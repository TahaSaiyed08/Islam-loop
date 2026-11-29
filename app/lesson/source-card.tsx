"use client";

import { Bookmark, ExternalLink } from "lucide-react";

import type { Source } from "@/content/schema";
import { citation } from "@/lib/lesson-ui";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { useProgress } from "@/store/use-progress";

type SourceCardProps = {
  source: Source;
  /** When set, shows an SSR-safe bookmark toggle for this lesson slug. */
  bookmarkSlug?: string;
};

// The SOURCE challenge: a large card with the quote, its citation, link, and optional bookmark.
export const SourceCard = ({ source, bookmarkSlug }: SourceCardProps) => {
  const hydrated = useHydrated();
  const ready = useProgress((s) => s.ready);
  const bookmarked = useProgress(
    (s) => !!bookmarkSlug && s.bookmarks.includes(bookmarkSlug)
  );
  const toggleBookmark = useProgress((s) => s.toggleBookmark);
  const isSaved = hydrated && ready && bookmarked;

  return (
    <figure
      data-testid="source-card"
      className="rounded-xl border-2 border-b-4 border-swan bg-card p-4 lg:p-6"
    >
      <blockquote className="break-words border-l-4 border-sand pl-4 font-quote text-xl leading-relaxed text-eel lg:text-2xl">
        <p>{source.quote}</p>
      </blockquote>
      <figcaption className="mt-4 space-y-2 text-base text-wolf">
        <p data-testid="citation">{citation(source)}</p>
        {source.key === "QURAN" && (
          <p>
            Qara&apos;i translation, via{" "}
            <a
              href="https://tanzil.net"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary underline underline-offset-4"
            >
              Tanzil
            </a>
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline underline-offset-4"
          >
            Read the full text
            <ExternalLink className="size-4" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>

          {bookmarkSlug && (
            <button
              type="button"
              onClick={() => toggleBookmark(bookmarkSlug)}
              aria-pressed={isSaved}
              aria-label={
                isSaved
                  ? "Saved quote — remove bookmark"
                  : "Save quote — add bookmark"
              }
              data-testid="bookmark-toggle"
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold transition-[border-color]",
                isSaved
                  ? "border-sand-line bg-sand-soft text-sand-ink"
                  : "border-swan bg-card text-wolf hover:bg-polar hover:text-eel"
              )}
            >
              <Bookmark
                aria-hidden
                className={cn("size-4", isSaved && "fill-current")}
              />
              <span>{isSaved ? "Saved quote" : "Save quote"}</span>
            </button>
          )}
        </div>
      </figcaption>
    </figure>
  );
};
