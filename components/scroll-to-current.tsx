"use client";

import { useEffect, useState } from "react";

import { ArrowDown, ArrowUp } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Duolingo-style floating jump button on /learn: appears whenever the learner
 * scrolls away from their active lesson node and smoothly scrolls back to it.
 */
export function ScrollToCurrent() {
  const [direction, setDirection] = useState<"up" | "down" | null>(null);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>(
      '[data-testid="current-lesson"]'
    );
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 80) setDirection("up");
      else if (rect.top > window.innerHeight - 100) setDirection("down");
      else setDirection(null);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (!direction) return null;

  const Icon = direction === "up" ? ArrowUp : ArrowDown;

  return (
    <div className="fixed bottom-24 right-4 z-40 lg:bottom-6 lg:right-8">
      <Button
        type="button"
        variant="default"
        size="icon"
        data-testid="scroll-to-current"
        aria-label="Jump to current lesson"
        onClick={() => {
          const el = document.querySelector<HTMLElement>(
            '[data-testid="current-lesson"]'
          );
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
        }}
        className="animate-duo-pop size-12 rounded-2xl shadow-md"
      >
        <Icon aria-hidden className="size-6 stroke-[2.75] text-primary" />
      </Button>
    </div>
  );
}
