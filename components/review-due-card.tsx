"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { DueReviewLesson } from "@/lib/review";
import { cn } from "@/lib/utils";

type ReviewDueCardProps = {
  dueLessons: DueReviewLesson[];
  hasCompleted: boolean;
  bookmarkCount: number;
};

export function ReviewDueCard({
  dueLessons,
  hasCompleted,
  bookmarkCount,
}: ReviewDueCardProps) {
  const count = dueLessons.length;

  return (
    <div
      className="space-y-3 rounded-2xl border-2 border-swan bg-card p-5"
      data-testid="review-due-card"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[19px] font-extrabold leading-7 text-eel">
          Review due
        </h3>
        <span
          data-testid="review-due-count"
          className={cn(
            "rounded-lg px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide",
            count > 0
              ? "bg-sand-soft text-sand-ink"
              : "bg-success-soft text-success"
          )}
        >
          {count > 0 ? `${count} due` : "Caught up"}
        </span>
      </div>

      {count > 0 ? (
        <>
          <ul className="space-y-2">
            {dueLessons.slice(0, 2).map((d) => (
              <li
                key={d.slug}
                className="flex items-center justify-between gap-2 rounded-xl border border-swan bg-polar px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-eel">
                    {d.lesson.title}
                  </p>
                  <p className="text-xs text-wolf">Lesson {d.slug}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide",
                    d.reason === "missed"
                      ? "bg-danger-soft text-danger"
                      : "bg-sand-soft text-sand-ink"
                  )}
                >
                  {d.reason === "missed" ? "Missed" : "Review"}
                </span>
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="w-full" size="lg" asChild>
            <Link href="/review" data-testid="review-due-cta">
              Start review
            </Link>
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-wolf">
            {hasCompleted
              ? "All finished lessons are fresh. Revisit any completed text or your saved quotes."
              : "Finish a lesson to unlock spaced-repetition practice and saved quotes."}
          </p>
          <Button
            variant="secondaryOutline"
            className="w-full"
            size="lg"
            asChild
          >
            <Link href="/review" data-testid="review-due-cta">
              {bookmarkCount > 0
                ? `Saved quotes (${bookmarkCount})`
                : "Open Smart Review"}
            </Link>
          </Button>
        </>
      )}
    </div>
  );
}
