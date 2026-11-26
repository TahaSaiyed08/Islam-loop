import { KidCompanion, type KidPose } from "@/components/kid-companion";
import type { UnitTheme } from "@/lib/unit-theme";

import { LessonButton } from "./lesson-button";
import { UnitBanner } from "./unit-banner";

const POSES: KidPose[] = ["wave", "book", "cheer"];

export type UnitLesson = {
  slug: string;
  title: string;
  isCheckpoint: boolean;
  status: "PREVIEW" | "APPROVED";
  state: "complete" | "available" | "locked";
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
  const placeOnRight = Math.floor(startIndex / 4) % 2 === 1;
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
                ? "pointer-events-auto absolute right-1 top-1/2 z-10 -translate-y-1/2 sm:right-8"
                : "pointer-events-auto absolute left-1 top-1/2 z-10 -translate-y-1/2 sm:left-8"
            }
          >
            <KidCompanion
              interactive
              mood={allComplete ? "celebrating" : "idle"}
              pose={pose}
              flip={placeOnRight}
              accent={theme.ring}
              className="h-[112px] w-[98px] sm:h-[132px] sm:w-[116px]"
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
            current={lesson.slug === currentSlug}
            percentage={percentage}
            theme={theme}
          />
        ))}
      </div>
    </>
  );
};
