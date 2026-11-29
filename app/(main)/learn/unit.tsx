import { KidCompanion, type KidPose } from "@/components/kid-companion";
import type { UnitTheme } from "@/lib/unit-theme";

import { LessonButton, ZIGZAG_OFFSETS } from "./lesson-button";
import { UnitBanner } from "./unit-banner";

const POSES: KidPose[] = ["wave", "book", "cheer"];

export type UnitLesson = {
  slug: string;
  title: string;
  isCheckpoint: boolean;
  status: "PREVIEW" | "APPROVED";
  state: "complete" | "available" | "locked";
  mastered?: boolean;
};

type UnitProps = {
  label: string;
  title: string;
  theme: UnitTheme;
  lessons: UnitLesson[];
  /** How many lessons of this tier come before this unit (keeps the zigzag going). */
  startIndex: number;
  currentSlug: string | null;
  /** Share of this unit's lessons that are finished; fills the ring. */
  percentage: number;
};

export const Unit = ({
  label,
  title,
  theme,
  lessons,
  startIndex,
  currentSlug,
  percentage,
}: UnitProps) => {
  const open = lessons.find(
    (l) => l.state !== "locked" && l.state !== "complete"
  );
  const avgRightOffset =
    lessons.reduce(
      (sum, _, i) =>
        sum + ZIGZAG_OFFSETS[(startIndex + i) % ZIGZAG_OFFSETS.length],
      0
    ) / Math.max(1, lessons.length);
  const placeOnRight =
    avgRightOffset !== 0
      ? avgRightOffset > 0
      : Math.floor(startIndex / 4) % 2 === 1;
  const pose = POSES[Math.floor(startIndex / 2) % POSES.length];
  const allComplete =
    lessons.length > 0 && lessons.every((l) => l.state === "complete");

  return (
    <>
      <UnitBanner
        label={label}
        title={title}
        theme={theme}
        href={open ? `/lesson/${open.slug}` : undefined}
        preview={lessons.some((l) => l.status === "PREVIEW")}
        lessons={lessons}
      />

      <div className="relative flex flex-col items-center py-2">
        {lessons.length >= 2 && (
          <div
            className={
              placeOnRight
                ? "pointer-events-auto absolute right-0 top-1/2 z-10 -translate-y-1/2 sm:right-8"
                : "pointer-events-auto absolute left-0 top-1/2 z-10 -translate-y-1/2 sm:left-8"
            }
          >
            <KidCompanion
              interactive
              mood={allComplete ? "celebrating" : "idle"}
              pose={pose}
              flip={placeOnRight}
              accent={theme.ring}
              className="h-[88px] w-[76px] sm:h-[132px] sm:w-[116px]"
              label={`Cheer companion for ${label}`}
            />
          </div>
        )}
        {lessons.map((lesson, i) => (
          <LessonButton
            key={lesson.slug}
            slug={lesson.slug}
            title={lesson.title}
            index={startIndex + i}
            isFirst={startIndex + i === 0}
            isCheckpoint={lesson.isCheckpoint}
            state={lesson.state}
            mastered={lesson.mastered}
            current={lesson.slug === currentSlug}
            percentage={percentage}
            theme={theme}
          />
        ))}
      </div>
    </>
  );
};
