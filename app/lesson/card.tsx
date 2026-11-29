import { useCallback, type KeyboardEvent } from "react";

import { useKey } from "react-use";

import { cn } from "@/lib/utils";

// Ported from sanidhyy/duolingo-clone (MIT): audio and images removed, colours
// mapped to the theme, keyboard access added (role, tabIndex, Space).
type CardProps = {
  id: number;
  text: string;
  /** Number key that picks this card. Omit for cards with no shortcut. */
  shortcut?: string;
  /** What the badge shows; defaults to the shortcut. */
  badge?: string;
  selected?: boolean;
  /** Highlighted as the right answer after a wrong pick (without marking aria-checked). */
  revealed?: boolean;
  onClick: () => void;
  status?: "correct" | "wrong" | "none";
  disabled?: boolean;
  type: "SELECT" | "ORDER";
  testId?: string;
};

export const Card = ({
  text,
  shortcut,
  badge,
  selected,
  revealed,
  onClick,
  status,
  disabled,
  type,
  testId,
}: CardProps) => {
  const highlighted = !!(selected || revealed);
  const handleClick = useCallback(() => {
    if (disabled) return;

    onClick();
  }, [disabled, onClick]);

  useKey(shortcut ?? "", () => shortcut && handleClick(), {}, [
    handleClick,
    shortcut,
  ]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      handleClick();
    }
  };

  return (
    <div
      role={type === "SELECT" ? "radio" : "button"}
      aria-checked={type === "SELECT" ? !!selected : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={onKeyDown}
      onClick={handleClick}
      data-testid={testId}
      data-status={highlighted ? status : undefined}
      className={cn(
        "h-full cursor-pointer rounded-[12px] border-2 border-b-4 border-swan bg-card p-4 transition-none hover:bg-polar active:translate-y-[2px] active:border-b-2 lg:p-6",
        highlighted && "border-sand-line bg-sand-soft hover:bg-sand-soft",
        highlighted &&
          status === "correct" &&
          "animate-duo-pop border-success-line bg-success-soft hover:bg-success-soft",
        highlighted &&
          status === "wrong" &&
          "animate-duo-shake border-danger-line bg-danger-soft hover:bg-danger-soft",
        disabled && "pointer-events-none hover:bg-card"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p
          className={cn(
            "min-w-0 break-words text-base font-semibold leading-snug text-eel lg:text-[19px]",
            highlighted && "text-sand-ink",
            highlighted && status === "correct" && "text-success",
            highlighted && status === "wrong" && "text-danger"
          )}
        >
          {text}
        </p>

        <div
          aria-hidden
          className={cn(
            "ml-4 flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-lg border-2 border-swan text-xs font-bold text-hare lg:h-[30px] lg:w-[30px] lg:text-[15px]",
            highlighted && "border-sand-line text-sand-ink",
            highlighted &&
              status === "correct" &&
              "border-success-line text-success",
            highlighted &&
              status === "wrong" &&
              "border-danger-line text-danger"
          )}
        >
          {badge ?? shortcut}
        </div>
      </div>
    </div>
  );
};
