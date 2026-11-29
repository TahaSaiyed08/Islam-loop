import { Flame, X } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import { useExitModal } from "@/store/use-exit-modal";

type HeaderProps = {
  percentage: number;
  exitLabel?: string;
  /** Consecutive correct answers in the current session (shows badge when >= 2). */
  combo?: number;
};

export const Header = ({
  percentage,
  exitLabel = "Leave the lesson",
  combo = 0,
}: HeaderProps) => {
  const { open } = useExitModal();

  return (
    <header className="mx-auto flex w-full max-w-[1140px] items-center justify-between gap-x-5 px-6 pt-[20px] sm:px-10 lg:gap-x-7 lg:pt-[50px]">
      <button
        type="button"
        onClick={open}
        aria-label={exitLabel}
        className="flex size-11 shrink-0 items-center justify-center rounded-md text-wolf transition-[background-color] hover:bg-polar"
      >
        <X className="size-7 stroke-[2.5]" />
      </button>

      <Progress
        value={percentage}
        aria-label="Lesson progress"
        className="min-w-0 flex-1"
      />

      {combo >= 2 && (
        <div
          key={combo}
          data-testid="lesson-combo"
          role="status"
          className="animate-duo-pop flex shrink-0 items-center gap-1 rounded-xl border-2 border-sand-line bg-sand-soft px-2.5 py-1 text-sm font-extrabold text-sand-ink"
        >
          <Flame aria-hidden className="size-4 fill-sand text-sand-dark" />
          <span>{combo} in a row!</span>
        </div>
      )}
    </header>
  );
};
