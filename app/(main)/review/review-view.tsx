"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import {
  BookOpen,
  Bookmark,
  ExternalLink,
  RotateCcw,
  Trash2,
} from "lucide-react";
import Link from "next/link";

import { Challenge } from "@/app/lesson/challenge";
import { Footer } from "@/app/lesson/footer";
import { ResultCard } from "@/app/lesson/result-card";
import { SourceCard } from "@/app/lesson/source-card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { isVisible, type Catalog, type PlayableLesson } from "@/lib/content";
import { citation, POINTS_PER_CORRECT } from "@/lib/lesson-ui";
import {
  buildReviewDeck,
  getDueReviewLessons,
  type ReviewDeckItem,
  type ReviewReason,
} from "@/lib/review";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { useProgress } from "@/store/use-progress";

type ReviewTab = "review" | "saved";

const REASON_META: Record<ReviewReason, { label: string; badgeClass: string }> =
  {
    missed: {
      label: "Needs another look",
      badgeClass: "border-danger-line bg-danger-soft text-danger",
    },
    low_accuracy: {
      label: "Boost accuracy",
      badgeClass: "border-sand-line bg-sand-soft text-sand-ink",
    },
    stale: {
      label: "Time to refresh",
      badgeClass: "border-brand-line bg-brand-soft text-primary",
    },
  };

export function ReviewView({
  lessons,
  tierNames,
}: {
  lessons: PlayableLesson[];
  tierNames: Record<number, string>;
}) {
  const hydrated = useHydrated();
  const {
    ready,
    completed,
    lessonStats,
    missedSlugs,
    bookmarks,
    recordReview,
    toggleBookmark,
  } = useProgress();

  const catalog = useMemo<Catalog>(
    () => ({
      tiers: [],
      lessons,
      bySlug: new Map(lessons.map((l) => [l.slug, l])),
      placement: [],
    }),
    [lessons]
  );

  const dueLessons = useMemo(
    () =>
      ready
        ? getDueReviewLessons(catalog, {
            completed,
            lessonStats,
            missedSlugs,
          })
        : [],
    [ready, catalog, completed, lessonStats, missedSlugs]
  );

  const savedLessons = useMemo(() => {
    if (!ready) return [];
    const seen = new Set<string>();
    const out: PlayableLesson[] = [];
    for (const slug of bookmarks) {
      if (seen.has(slug)) continue;
      seen.add(slug);
      const lesson = catalog.bySlug.get(slug);
      if (lesson && isVisible(lesson)) {
        out.push(lesson);
      }
    }
    return out;
  }, [ready, bookmarks, catalog]);

  const [tab, setTab] = useState<ReviewTab>("review");
  const [sessionDeck, setSessionDeck] = useState<ReviewDeckItem[] | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number>();
  const [placed, setPlaced] = useState<number[]>([]);
  const [status, setStatus] = useState<"none" | "correct" | "wrong">("none");
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [showSource, setShowSource] = useState(false);

  const recorded = useRef(false);
  const tabReviewRef = useRef<HTMLButtonElement>(null);
  const tabSavedRef = useRef<HTMLButtonElement>(null);

  const autoDeck = useMemo(
    () =>
      ready && sessionDeck === null
        ? buildReviewDeck(catalog, { completed, lessonStats, missedSlugs }, 5)
        : null,
    [ready, sessionDeck, catalog, completed, lessonStats, missedSlugs]
  );

  const activeDeck = sessionDeck ?? autoDeck;

  const startDeck = (includeFreshCompleted = false) => {
    const nextDeck = buildReviewDeck(
      catalog,
      { completed, lessonStats, missedSlugs },
      5,
      new Date(),
      { includeFreshCompleted }
    );
    recorded.current = false;
    setSessionDeck(nextDeck);
    setActiveIndex(0);
    setSelectedOption(undefined);
    setPlaced([]);
    setStatus("none");
    setResults({});
    setShowSource(false);
  };

  const isSessionDone =
    activeDeck !== null &&
    activeDeck.length > 0 &&
    activeIndex >= activeDeck.length;

  useEffect(() => {
    if (isSessionDone && activeDeck && !recorded.current) {
      recorded.current = true;
      const slugs = Array.from(new Set(activeDeck.map((d) => d.lessonSlug)));
      const correctCount = Object.values(results).filter(Boolean).length;
      const earnedPoints = correctCount * POINTS_PER_CORRECT;
      const passedAll = correctCount === activeDeck.length;
      recordReview(slugs, earnedPoints, passedAll);
    }
  }, [isSessionDone, activeDeck, results, recordReview]);

  const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next: ReviewTab = tab === "review" ? "saved" : "review";
      setTab(next);
      (next === "review" ? tabReviewRef : tabSavedRef).current?.focus();
    }
  };

  const currentItem =
    activeDeck && activeIndex < activeDeck.length
      ? activeDeck[activeIndex]
      : null;

  const freezeDeck = () => {
    if (sessionDeck === null && activeDeck) {
      setSessionDeck(activeDeck);
    }
  };

  const onContinue = () => {
    if (!currentItem) return;
    freezeDeck();

    if (status !== "none") {
      setActiveIndex((i) => i + 1);
      setStatus("none");
      setSelectedOption(undefined);
      setPlaced([]);
      setShowSource(false);
      return;
    }

    let ok: boolean;
    if (currentItem.challenge.type === "SELECT") {
      if (!selectedOption) return;
      ok = !!currentItem.challenge.options.find((o) => o.id === selectedOption)
        ?.correct;
    } else {
      if (placed.length !== currentItem.challenge.items.length) return;
      ok = placed.every((idx, pos) => idx === pos);
    }
    setResults((r) => ({ ...r, [currentItem.id]: ok }));
    setStatus(ok ? "correct" : "wrong");
  };

  const footerDisabled = !currentItem
    ? true
    : status === "none" &&
      (currentItem.challenge.type === "SELECT"
        ? !selectedOption
        : placed.length !== currentItem.challenge.items.length);

  return (
    <div
      className="px-4 pb-10 sm:px-6"
      data-testid="review-page"
      data-hydrated={hydrated}
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2">
          <h1 className="text-4xl font-bold leading-tight text-eel">
            Smart Review
          </h1>
          <p className="text-lg text-wolf">
            Practise missed and due questions with spaced repetition, and
            revisit the quotes you have bookmarked.
          </p>
        </header>

        <div
          role="tablist"
          aria-label="Review sections"
          onKeyDown={onTabKeyDown}
          className="flex flex-wrap gap-2"
        >
          <button
            ref={tabReviewRef}
            id="tab-review"
            type="button"
            role="tab"
            aria-selected={tab === "review"}
            aria-controls="panel-review"
            data-testid="tab-review"
            onClick={() => setTab("review")}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition-[border-color]",
              tab === "review"
                ? "border-brand-line bg-brand-soft text-primary"
                : "border-swan bg-card text-wolf hover:bg-polar hover:text-eel"
            )}
          >
            <RotateCcw aria-hidden className="size-4" />
            <span>Smart Review</span>
            {ready && (
              <span className="rounded-md bg-background/80 px-2 py-0.5 text-xs font-extrabold text-eel">
                {dueLessons.length}
              </span>
            )}
          </button>

          <button
            ref={tabSavedRef}
            id="tab-saved"
            type="button"
            role="tab"
            aria-selected={tab === "saved"}
            aria-controls="panel-saved"
            data-testid="tab-saved"
            onClick={() => setTab("saved")}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition-[border-color]",
              tab === "saved"
                ? "border-brand-line bg-brand-soft text-primary"
                : "border-swan bg-card text-wolf hover:bg-polar hover:text-eel"
            )}
          >
            <Bookmark aria-hidden className="size-4" />
            <span>Saved Quotes</span>
            {ready && (
              <span className="rounded-md bg-background/80 px-2 py-0.5 text-xs font-extrabold text-eel">
                {savedLessons.length}
              </span>
            )}
          </button>
        </div>

        {tab === "review" && (
          <section
            id="panel-review"
            role="tabpanel"
            aria-labelledby="tab-review"
            className="space-y-5"
          >
            {!ready || activeDeck === null ? (
              <div className="rounded-2xl border-2 border-swan bg-card p-6 text-wolf">
                Loading your review queue…
              </div>
            ) : currentItem ? (
              <div
                className="space-y-5 rounded-2xl border-2 border-swan bg-card p-5 sm:p-6"
                data-testid="review-session"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wide text-wolf">
                      Question {activeIndex + 1} of {activeDeck.length}
                    </span>
                    <span
                      className={cn(
                        "rounded-lg border px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide",
                        REASON_META[currentItem.reason].badgeClass
                      )}
                    >
                      {REASON_META[currentItem.reason].label}
                    </span>
                  </div>

                  <Progress
                    value={Math.round((activeIndex / activeDeck.length) * 100)}
                    aria-label="Review progress"
                  />

                  <p className="text-sm font-bold text-wolf">
                    Tier {currentItem.tier} ·{" "}
                    {tierNames[currentItem.tier] ?? ""} ·{" "}
                    <Link
                      href={`/lesson/${currentItem.lessonSlug}`}
                      className="text-primary underline underline-offset-4"
                    >
                      {currentItem.lessonTitle}
                    </Link>
                  </p>
                </div>

                <h2 className="text-xl font-extrabold leading-snug text-eel sm:text-2xl">
                  {currentItem.challenge.question}
                </h2>

                {currentItem.primarySource && (
                  <div className="space-y-3">
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      className="min-h-11 gap-1.5"
                      aria-expanded={showSource}
                      onClick={() => setShowSource((v) => !v)}
                      data-testid="review-source-toggle"
                    >
                      <BookOpen aria-hidden className="size-4" />
                      {showSource ? "Hide source" : "View source"}
                    </Button>
                    {showSource && (
                      <SourceCard
                        source={currentItem.primarySource}
                        bookmarkSlug={currentItem.lessonSlug}
                      />
                    )}
                  </div>
                )}

                <Challenge
                  challenge={currentItem.challenge}
                  status={status}
                  selectedOption={selectedOption}
                  onSelect={(id) => {
                    if (status !== "none") return;
                    freezeDeck();
                    setSelectedOption(id);
                  }}
                  placed={placed}
                  onPlace={(i) => {
                    if (status !== "none" || placed.includes(i)) return;
                    freezeDeck();
                    const nextPlaced = [...placed, i];
                    setPlaced(nextPlaced);
                    if (
                      currentItem.challenge.type === "ORDER" &&
                      nextPlaced.length === currentItem.challenge.items.length
                    ) {
                      requestAnimationFrame(() => {
                        document
                          .querySelector<HTMLButtonElement>(
                            '[data-testid="check"]'
                          )
                          ?.focus();
                      });
                    }
                  }}
                  onUnplace={(i) =>
                    status === "none" &&
                    setPlaced((p) => p.filter((x) => x !== i))
                  }
                />

                <Footer
                  className={cn(
                    "static mt-4 rounded-2xl border-2 lg:min-h-[112px]",
                    status === "none" && "border-swan"
                  )}
                  disabled={footerDisabled}
                  status={status}
                  label="Check"
                  explanation={
                    status !== "none" ? currentItem.challenge.explanation : null
                  }
                  onCheck={onContinue}
                />
              </div>
            ) : isSessionDone && activeDeck ? (
              (() => {
                const correctCount =
                  Object.values(results).filter(Boolean).length;
                const earnedPoints = correctCount * POINTS_PER_CORRECT;
                const reviewedSlugs = Array.from(
                  new Set(activeDeck.map((d) => d.lessonSlug))
                );
                return (
                  <div
                    className="space-y-6 rounded-2xl border-2 border-swan bg-card p-6"
                    data-testid="review-summary"
                  >
                    <div className="space-y-1 text-center">
                      <h2 className="text-2xl font-extrabold text-eel">
                        Review complete!
                      </h2>
                      <p className="text-wolf">
                        You answered {correctCount} of {activeDeck.length}{" "}
                        questions right.
                      </p>
                    </div>

                    <div className="flex w-full items-center gap-4">
                      <ResultCard variant="points" value={earnedPoints} />
                      <ResultCard
                        variant="score"
                        label="Review score"
                        value={`${correctCount}/${activeDeck.length}`}
                      />
                    </div>

                    <div className="space-y-2">
                      <h3 className="text-sm font-extrabold uppercase tracking-wide text-wolf">
                        Lessons reviewed
                      </h3>
                      <ul className="flex flex-wrap gap-2">
                        {reviewedSlugs.map((slug) => {
                          const lesson = catalog.bySlug.get(slug);
                          return (
                            <li key={slug}>
                              <Link
                                href={`/lesson/${slug}`}
                                className="inline-flex min-h-11 items-center rounded-xl border-2 border-swan bg-polar px-3 py-1.5 text-sm font-bold text-primary hover:border-brand-line hover:bg-brand-soft"
                              >
                                {slug}
                                {lesson ? ` · ${lesson.title}` : ""}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        variant="secondary"
                        size="lg"
                        onClick={() => startDeck(true)}
                        data-testid="review-next-set"
                      >
                        Review next set
                      </Button>
                      <Button
                        asChild
                        variant="default"
                        size="lg"
                        className="min-h-11"
                      >
                        <Link href="/learn">Back to path</Link>
                      </Button>
                    </div>
                  </div>
                );
              })()
            ) : completed.length > 0 ? (
              <div
                className="space-y-4 rounded-2xl border-2 border-swan bg-card p-6"
                data-testid="review-caught-up"
              >
                <h2 className="text-2xl font-extrabold text-eel">
                  You&apos;re all caught up!
                </h2>
                <p className="text-wolf">
                  None of your completed lessons are due right now. You can
                  still run a quick 5-question refresher on lessons you have
                  already finished.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    onClick={() => startDeck(true)}
                    data-testid="practise-completed-btn"
                  >
                    Practise completed lessons
                  </Button>
                  <Button asChild variant="default" size="lg">
                    <Link href="/learn">Back to path</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div
                className="space-y-4 rounded-2xl border-2 border-swan bg-card p-6"
                data-testid="review-empty"
              >
                <h2 className="text-2xl font-extrabold text-eel">
                  Nothing to review yet
                </h2>
                <p className="text-wolf">
                  Smart Review builds a 5-question deck from completed and
                  missed lessons using spaced repetition. Complete your first
                  lesson to get started.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button asChild variant="secondary" size="lg">
                    <Link href="/learn">Start learning</Link>
                  </Button>
                  <Button asChild variant="default" size="lg">
                    <Link href="/placement">Find my level</Link>
                  </Button>
                </div>
              </div>
            )}
          </section>
        )}

        {tab === "saved" && (
          <section
            id="panel-saved"
            role="tabpanel"
            aria-labelledby="tab-saved"
            className="space-y-4"
          >
            {!ready ? (
              <div className="rounded-2xl border-2 border-swan bg-card p-6 text-wolf">
                Loading saved quotes…
              </div>
            ) : savedLessons.length === 0 ? (
              <div
                className="space-y-4 rounded-2xl border-2 border-swan bg-card p-6"
                data-testid="saved-quotes-empty"
              >
                <h2 className="text-2xl font-extrabold text-eel">
                  No saved quotes yet
                </h2>
                <p className="text-wolf">
                  Tap &ldquo;Save quote&rdquo; on any lesson source card or
                  completion screen to keep your favourite passages here.
                </p>
                <Button asChild variant="secondary" size="lg">
                  <Link href="/learn">Explore lessons</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-4">
                {savedLessons.map((lesson) => {
                  const readable = lesson.sources.filter(
                    (s) => s.role !== "family"
                  );
                  const sourcesToShow =
                    readable.length > 0 ? readable : lesson.sources;
                  return (
                    <li
                      key={lesson.slug}
                      data-testid={`saved-quote-${lesson.slug}`}
                      className="space-y-4 rounded-2xl border-2 border-swan bg-card p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link
                          href={`/lesson/${lesson.slug}`}
                          className="text-lg font-extrabold text-primary underline underline-offset-4"
                        >
                          Tier {lesson.tier} · {lesson.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleBookmark(lesson.slug)}
                          aria-label={`Remove saved quote from ${lesson.title}`}
                          data-testid={`remove-bookmark-${lesson.slug}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 border-swan bg-card px-3 py-1.5 text-sm font-extrabold text-wolf transition-[border-color] hover:border-danger-line hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 aria-hidden className="size-4" />
                          <span>Remove</span>
                        </button>
                      </div>

                      <div className="space-y-4">
                        {sourcesToShow.map((source, idx) => (
                          <figure key={idx} className="space-y-2">
                            <blockquote className="break-words border-l-4 border-sand pl-4 font-quote text-lg leading-relaxed text-eel">
                              <p>{source.quote}</p>
                            </blockquote>
                            <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm text-wolf">
                              <span>{citation(source)}</span>
                              <a
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary underline underline-offset-4"
                              >
                                Read the full text
                                <ExternalLink className="size-4" aria-hidden />
                                <span className="sr-only">
                                  (opens in a new tab)
                                </span>
                              </a>
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
