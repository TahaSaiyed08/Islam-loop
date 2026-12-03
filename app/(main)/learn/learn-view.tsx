"use client";

import { useMemo, useState } from "react";

import { Lock, RotateCcw, Search, X } from "lucide-react";
import Link from "next/link";

import { DailyQuests } from "@/components/daily-quests";
import { FeedWrapper } from "@/components/feed-wrapper";
import { Promo } from "@/components/promo";
import { TierCard } from "@/components/quests";
import { ReviewDueCard } from "@/components/review-due-card";
import { ScrollToCurrent } from "@/components/scroll-to-current";
import { StickyWrapper } from "@/components/sticky-wrapper";
import { Button } from "@/components/ui/button";
import { UserProgress } from "@/components/user-progress";
import type { Catalog, PlayableLesson } from "@/lib/content";
import { computePath, nextLessonSlug } from "@/lib/path";
import { getDueReviewLessons } from "@/lib/review";
import { unitTheme } from "@/lib/unit-theme";
import { useProgress } from "@/store/use-progress";

import { Header } from "./header";
import { Unit, type UnitLesson } from "./unit";

export type LearnLesson = Omit<UnitLesson, "state" | "mastered">;
export type LearnUnit = { unit: number; name?: string; lessons: LearnLesson[] };
export type LearnTier = {
  tier: number;
  name: string;
  total: number;
  units: LearnUnit[];
};

type StatusFilter = "all" | "open" | "completed";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "completed", label: "Completed" },
];

export function LearnView({
  tiers,
  reviewLessons = [],
}: {
  tiers: LearnTier[];
  reviewLessons?: PlayableLesson[];
}) {
  const { ready, completed, placement, lessonStats, missedSlugs, bookmarks } =
    useProgress();
  const startTier = placement?.startTier ?? 1;

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const path = useMemo(
    () =>
      computePath(
        tiers.map((t) => ({
          tier: t.tier,
          lessons: t.units.flatMap((u) =>
            u.lessons.map((l) => ({
              slug: l.slug,
              isCheckpoint: l.isCheckpoint,
            }))
          ),
        })),
        new Set(completed),
        startTier
      ),
    [tiers, completed, startTier]
  );

  const states = useMemo(
    () =>
      new Map(
        path.flatMap((t) => t.lessons.map((l) => [l.slug, l.state] as const))
      ),
    [path]
  );
  const currentSlug = nextLessonSlug(path);
  const currentTier =
    tiers.find((t) =>
      t.units.some((u) => u.lessons.some((l) => l.slug === currentSlug))
    ) ??
    tiers.find((t) => t.units.some((u) => u.lessons.length > 0)) ??
    tiers[0];
  const currentLessons = currentTier.units.flatMap((u) => u.lessons);
  const checkpoint = currentLessons.find((l) => l.isCheckpoint);

  const reviewCatalog = useMemo<Catalog>(
    () => ({
      tiers: [],
      lessons: reviewLessons,
      bySlug: new Map(reviewLessons.map((l) => [l.slug, l])),
      placement: [],
    }),
    [reviewLessons]
  );

  const dueLessons = useMemo(
    () =>
      ready
        ? getDueReviewLessons(reviewCatalog, {
            completed,
            lessonStats,
            missedSlugs,
          })
        : [],
    [ready, reviewCatalog, completed, lessonStats, missedSlugs]
  );

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0 || statusFilter !== "all";

  const totalVisibleLessons = useMemo(
    () =>
      tiers.reduce(
        (sum, t) => sum + t.units.reduce((n, u) => n + u.lessons.length, 0),
        0
      ),
    [tiers]
  );

  const filteredTiers = useMemo(() => {
    if (!isFiltering) return null;
    return tiers
      .map((t) => {
        const tierLabel = `tier ${t.tier}`;
        const units = t.units
          .map((u) => {
            const lessons = u.lessons.filter((l) => {
              const state = states.get(l.slug) ?? "locked";
              if (statusFilter === "open" && state !== "available") {
                return false;
              }
              if (statusFilter === "completed" && state !== "complete") {
                return false;
              }
              if (!normalizedQuery) return true;
              return (
                l.title.toLowerCase().includes(normalizedQuery) ||
                l.slug.toLowerCase().includes(normalizedQuery) ||
                (u.name?.toLowerCase().includes(normalizedQuery) ?? false) ||
                t.name.toLowerCase().includes(normalizedQuery) ||
                tierLabel.includes(normalizedQuery)
              );
            });
            return { ...u, lessons };
          })
          .filter((u) => u.lessons.length > 0);
        return { ...t, units };
      })
      .filter((t) => t.units.length > 0);
  }, [isFiltering, tiers, states, statusFilter, normalizedQuery]);

  const matchingCount = useMemo(() => {
    if (!filteredTiers) return totalVisibleLessons;
    return filteredTiers.reduce(
      (sum, t) => sum + t.units.reduce((n, u) => n + u.lessons.length, 0),
      0
    );
  }, [filteredTiers, totalVisibleLessons]);

  const displayedTiers = filteredTiers ?? tiers;

  return (
    <div className="flex flex-row-reverse gap-[48px] px-4 lg:px-6">
      <StickyWrapper>
        <UserProgress />
        <Promo />
        <DailyQuests />
        <ReviewDueCard
          dueLessons={dueLessons}
          hasCompleted={ready && completed.length > 0}
          bookmarkCount={ready ? bookmarks.length : 0}
        />
        <TierCard
          tier={currentTier.tier}
          name={currentTier.name}
          done={
            currentLessons.filter((l) => states.get(l.slug) === "complete")
              .length
          }
          open={currentLessons.length}
          hasCheckpoint={!!checkpoint}
          checkpointDone={
            !!checkpoint && states.get(checkpoint.slug) === "complete"
          }
        />
      </StickyWrapper>

      <FeedWrapper>
        {dueLessons.length > 0 && (
          <div
            data-testid="mobile-review-due"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border-2 border-sand-line bg-sand-soft px-4 py-3 lg:hidden"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <RotateCcw
                aria-hidden
                className="size-5 shrink-0 text-sand-ink"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-sand-ink">
                  {dueLessons.length} lesson
                  {dueLessons.length === 1 ? "" : "s"} due for review
                </p>
                <p className="truncate text-xs font-semibold text-eel">
                  {dueLessons[0].lesson.title}
                </p>
              </div>
            </div>
            <Button
              asChild
              size="sm"
              variant="primary"
              className="min-h-[44px] shrink-0"
            >
              <Link href="/review">Review</Link>
            </Button>
          </div>
        )}

        <div className="mb-6 space-y-3">
          <div className="relative">
            <label htmlFor="learn-search" className="sr-only">
              Search lessons, units, or tiers
            </label>
            <Search
              aria-hidden
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-wolf"
            />
            <input
              id="learn-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lessons, units, or tiers…"
              data-testid="learn-search"
              className="min-h-[44px] w-full rounded-xl border-2 border-swan bg-card pl-10 pr-11 text-base text-eel placeholder:text-wolf"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-wolf hover:text-eel"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="radiogroup"
            aria-label="Filter lessons by status"
          >
            {STATUS_FILTERS.map(({ value, label }) => {
              const active = statusFilter === value;
              return (
                <Button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  variant={active ? "sidebarOutline" : "default"}
                  className="min-h-[44px] px-4"
                  data-testid={`filter-${value}`}
                  onClick={() => setStatusFilter(value)}
                >
                  {label}
                </Button>
              );
            })}
          </div>

          <nav
            aria-label="Jump to tier"
            className="flex w-full max-w-full gap-2 overflow-x-auto pb-1 lg:flex-wrap"
          >
            {tiers.map((t) => {
              const tp = path.find((p) => p.tier === t.tier);
              return (
                <a
                  key={t.tier}
                  href={`#tier-${t.tier}`}
                  onClick={() => {
                    if (isFiltering) {
                      setQuery("");
                      setStatusFilter("all");
                    }
                  }}
                  aria-label={`Jump to Tier ${t.tier}: ${t.name}`}
                  data-testid={`tier-jump-${t.tier}`}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border-2 border-swan bg-card px-3 text-sm font-extrabold text-eel transition-[border-color] hover:border-brand-line hover:bg-brand-soft"
                >
                  {!tp?.open && (
                    <Lock aria-hidden className="size-3.5 text-wolf" />
                  )}
                  <span>Tier {t.tier}</span>
                </a>
              );
            })}
          </nav>

          {isFiltering && (
            <p
              aria-live="polite"
              className="text-sm font-semibold text-wolf"
              data-testid="learn-filter-count"
            >
              Showing {matchingCount} of {totalVisibleLessons} lessons
            </p>
          )}
        </div>

        {isFiltering && displayedTiers.length === 0 ? (
          <div className="rounded-2xl border-2 border-swan bg-card p-6 text-center">
            <p className="text-lg font-extrabold text-eel">
              No lessons match your filters
            </p>
            <p className="mt-1 text-sm text-wolf">
              Try a different keyword or reset the status filter.
            </p>
            <Button
              type="button"
              variant="secondaryOutline"
              className="mt-4 min-h-[44px]"
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </Button>
          </div>
        ) : (
          displayedTiers.map((t) => {
            const tp = path.find((p) => p.tier === t.tier);
            const count = t.units.reduce((n, u) => n + u.lessons.length, 0);
            const pending = isFiltering ? 0 : t.total - count;
            let offset = 0;
            return (
              <section
                key={t.tier}
                id={`tier-${t.tier}`}
                aria-label={`Tier ${t.tier}`}
                data-testid={`tier-${t.tier}`}
                data-open={tp?.open}
                className="scroll-mt-20 lg:scroll-mt-8"
              >
                <Header title={`Tier ${t.tier} · ${t.name}`} />
                {!isFiltering && tp?.skipped && (
                  <p
                    className="mb-4 text-center text-sm font-bold text-wolf"
                    data-testid={`skipped-${t.tier}`}
                  >
                    Skipped through placement. You can still open any lesson
                    here.
                  </p>
                )}
                {pending > 0 && (
                  <p className="mb-5 text-center text-wolf">
                    {count === 0
                      ? "These lessons are still being checked against their sources."
                      : `${pending} more lesson${pending === 1 ? " is" : "s are"} still being checked against their sources.`}
                  </p>
                )}

                {t.units
                  .filter((u) => u.lessons.length > 0)
                  .map((u) => {
                    const lessons: UnitLesson[] = u.lessons.map((l) => {
                      const state = states.get(l.slug) ?? "locked";
                      return {
                        ...l,
                        state,
                        mastered:
                          ready &&
                          state === "complete" &&
                          lessonStats[l.slug]?.bestAccuracy === 100,
                      };
                    });
                    const startIndex = offset;
                    offset += lessons.length;
                    const finished = lessons.filter(
                      (l) => l.state === "complete"
                    ).length;
                    return (
                      <div key={u.unit} className="mb-10">
                        <Unit
                          label={`Tier ${t.tier} · Unit ${u.unit}`}
                          title={
                            u.name ??
                            `${lessons.length} lesson${lessons.length === 1 ? "" : "s"}`
                          }
                          theme={unitTheme(u.unit)}
                          lessons={lessons}
                          startIndex={startIndex}
                          currentSlug={currentSlug}
                          percentage={(finished / lessons.length) * 100}
                        />
                      </div>
                    );
                  })}
              </section>
            );
          })
        )}

        <ScrollToCurrent />
      </FeedWrapper>
    </div>
  );
}
