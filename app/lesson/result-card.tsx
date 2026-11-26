"use client";

import { useEffect, useState } from "react";

import { Check, Star } from "lucide-react";

import { cn } from "@/lib/utils";

type ResultCardProps = {
  value: number | string;
  variant: "points" | "score";
  label?: string;
};

// Ported from sanidhyy/duolingo-clone (MIT): coloured frame, label band, surface
// panel with an icon and animated count-up value. Variants are points and score.
export const ResultCard = ({ value, variant, label }: ResultCardProps) => {
  const Icon = variant === "points" ? Star : Check;
  const [animated, setAnimated] = useState<number | null>(null);

  useEffect(() => {
    if (typeof value !== "number" || value <= 0) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    let frame = 0;
    const start = performance.now();
    const duration = 550;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimated(Math.round(eased * value));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  const display =
    typeof value === "number" && animated !== null ? animated : value;

  return (
    <div
      data-testid={`result-${variant}`}
      className={cn(
        "animate-duo-pop w-full rounded-2xl border-2",
        variant === "points" && "border-sand bg-sand",
        variant === "score" && "border-brand bg-brand"
      )}
    >
      <div
        className={cn(
          "rounded-t-xl p-1.5 text-center text-xs font-extrabold uppercase tracking-wide",
          variant === "points" && "bg-sand text-accent-foreground",
          variant === "score" && "bg-brand text-white"
        )}
      >
        {label ?? (variant === "points" ? "Points earned" : "Lesson complete")}
      </div>

      <div
        className={cn(
          "flex items-center justify-center rounded-2xl bg-card p-6 text-xl font-extrabold",
          variant === "points" && "text-sand-ink",
          variant === "score" && "text-primary"
        )}
      >
        <Icon
          aria-hidden
          className={cn(
            "mr-1.5 h-7 w-7",
            variant === "points" && "fill-sand text-sand-dark",
            variant === "score" && "stroke-[3.5]"
          )}
        />
        {display}
      </div>
    </div>
  );
};
