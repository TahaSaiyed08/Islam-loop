"use client";

import { Check, Crown, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { CircularProgressbarWithChildren } from "react-circular-progressbar";

import { Button } from "@/components/ui/button";
import type { UnitTheme } from "@/lib/unit-theme";
import { cn } from "@/lib/utils";

import "react-circular-progressbar/dist/styles.css";

type LessonButtonProps = {
  slug: string;
  title: string;
  /** Position along the tier's path; the zigzag continues across its units. */
  index: number;
  state: "complete" | "available" | "locked";
  current?: boolean;
  /** The tier checkpoint gets the crown. */
  isCheckpoint?: boolean;
  /** Completed with 100% first-try accuracy. */
  mastered?: boolean;
  percentage: number;
  isFirst?: boolean;
  theme: UnitTheme;
};

// Measured sinusoidal zigzag offsets (px) from signed-in Duolingo /learn
// inspection (cycle of 8: 0, ±45, ±70, ±45) with tighter 12px/20px vertical gaps.
export const ZIGZAG_OFFSETS = [0, -45, -70, -45, 0, 45, 70, 45] as const;

// Ported from sanidhyy/duolingo-clone (MIT): 70px round 3D buttons, Start bubble
// and progress ring, tuned to Duolingo's measured curve and vertical rhythm.
export const LessonButton = ({
  slug,
  title,
  index,
  state,
  current,
  isCheckpoint,
  mastered,
  percentage,
  isFirst,
  theme,
}: LessonButtonProps) => {
  const cycleIndex = index % ZIGZAG_OFFSETS.length;
  const rightPosition = ZIGZAG_OFFSETS[cycleIndex];
  const isPeakStep =
    cycleIndex === 2 || cycleIndex === 3 || cycleIndex === 6 || cycleIndex === 7;

  const locked = state === "locked";
  const isCompleted = state === "complete";

  const Icon = isCompleted ? Check : isCheckpoint ? Crown : Star;
  const label = `${title}, lesson ${slug}${isCheckpoint ? ", checkpoint" : ""}, ${
    isCompleted
      ? "completed"
      : locked
        ? "locked"
        : current
          ? "start here"
          : "open"
  }${isCompleted && mastered ? ", 100% mastery" : ""}`;

  const button = (
    <Button
      size="rounded"
      variant={locked ? "locked" : "secondary"}
      className={cn(
        "h-[70px] w-[70px] border-b-8 active:border-t-8",
        !locked && theme.node
      )}
      tabIndex={-1}
      aria-label={label}
      data-testid={`lesson-button-${slug}`}
    >
      <Icon
        className={cn(
          "h-10 w-10",
          locked
            ? "fill-hare stroke-hare text-hare"
            : "fill-primary-foreground text-primary-foreground",
          isCompleted && "fill-none stroke-[4]"
        )}
      />
    </Button>
  );

  return (
    <Link
      href={`/lesson/${slug}`}
      prefetch={locked ? false : undefined}
      aria-label={label}
      aria-disabled={locked}
      tabIndex={locked ? -1 : undefined}
      data-testid={`lesson-${slug}`}
      data-state={state}
      data-current={current ? "true" : undefined}
      style={{ pointerEvents: locked ? "none" : "auto" }}
    >
      <div
        className="relative"
        style={{
          right: `${rightPosition}px`,
          marginTop:
            isFirst && !isCompleted
              ? 52
              : current
                ? 36
                : isPeakStep
                  ? 20
                  : 12,
        }}
      >
        {current ? (
          <div
            className="relative h-[102px] w-[102px]"
            data-testid="current-lesson"
          >
            <div
              aria-hidden
              className="animate-duo-pulse-ring pointer-events-none absolute inset-1 rounded-full border-4"
              style={{ borderColor: theme.ring }}
            />
            <div
              className={`animate-duo-bob absolute -top-6 left-2.5 z-10 rounded-xl border-2 border-swan bg-card px-3 py-2.5 font-extrabold uppercase tracking-wide shadow-sm motion-reduce:animate-none ${theme.ink}`}
            >
              Start<span className="sr-only"> {title}</span>
              <div
                className="absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 transform border-x-8 border-t-8 border-x-transparent border-t-swan"
                aria-hidden
              />
            </div>
            <CircularProgressbarWithChildren
              value={Number.isNaN(percentage) ? 0 : percentage}
              styles={{
                path: {
                  stroke: theme.ring,
                },
                trail: {
                  stroke: "hsl(var(--swan))",
                },
              }}
            >
              {button}
            </CircularProgressbarWithChildren>
          </div>
        ) : (
          button
        )}
        {isCompleted && mastered && (
          <span
            aria-hidden
            data-testid={`lesson-mastered-${slug}`}
            title="100% mastery"
            className="pointer-events-none absolute -bottom-1 -right-1 z-20 flex size-6 items-center justify-center rounded-full border-2 border-card bg-sand text-accent-foreground shadow-sm"
          >
            <Sparkles className="size-3.5 stroke-[2.5]" />
          </span>
        )}
      </div>
    </Link>
  );
};
