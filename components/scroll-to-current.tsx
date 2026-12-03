"use client";

import { useEffect, useRef, useState } from "react";

import { ArrowDown, ArrowUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useProgress } from "@/store/use-progress";

/**
 * Duolingo-style floating jump button on /learn: appears whenever the learner
 * scrolls away from their active lesson node and smoothly scrolls back to it.
 */
export function ScrollToCurrent() {
  const [direction, setDirection] = useState<"up" | "down" | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const ready = useProgress((s) => s.ready);
  const completed = useProgress((s) => s.completed);
  const placement = useProgress((s) => s.placement);

  useEffect(() => {
    const update = () => {
      const el = document.querySelector<HTMLElement>(
        '[data-testid="current-lesson"]'
      );
      if (!el || !el.isConnected) {
        setDirection(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 80) setDirection("up");
      else if (rect.top > window.innerHeight + 48) setDirection("down");
      else setDirection(null);
    };

    update();
    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        update();
      });
    };

    const root = document.getElementById("main") ?? document.body;
    const observer = new MutationObserver((mutations) => {
      const wrap = wrapperRef.current;
      const relevant = mutations.some((m) => !wrap || !wrap.contains(m.target));
      if (relevant) scheduleUpdate();
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-testid", "data-current"],
    });

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ready, completed, placement]);

  if (!direction) return null;

  const Icon = direction === "up" ? ArrowUp : ArrowDown;

  return (
    <div
      ref={wrapperRef}
      className="pointer-events-none sticky bottom-[90px] z-40 -mt-12 flex justify-end lg:bottom-6"
    >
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
        className="pointer-events-auto animate-duo-pop size-12 rounded-2xl shadow-md"
      >
        <Icon aria-hidden className="size-6 stroke-[2.75] text-primary" />
      </Button>
    </div>
  );
}
