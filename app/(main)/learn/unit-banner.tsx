"use client";

import { useState } from "react";

import { Check, Crown, Lock, NotebookText, Play } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { UnitTheme } from "@/lib/unit-theme";
import { cn } from "@/lib/utils";

import type { UnitLesson } from "./unit";

type UnitBannerProps = {
  /** Small label above the title, e.g. "Tier 1 · Unit 1". */
  label: string;
  title: string;
  /** The lesson "Continue" opens; hidden when nothing in the unit is open. */
  href?: string;
  /** Any lesson in the unit is still under review. */
  preview?: boolean;
  theme: UnitTheme;
  /** Lessons in this unit for the interactive Unit Guidebook modal. */
  lessons?: UnitLesson[];
};

// Ported from sanidhyy/duolingo-clone (MIT): coloured banner with title,
// guidebook overview modal, and Continue action.
export const UnitBanner = ({
  label,
  title,
  href,
  preview,
  theme,
  lessons = [],
}: UnitBannerProps) => {
  const [guideOpen, setGuideOpen] = useState(false);
  const doneCount = lessons.filter((l) => l.state === "complete").length;

  return (
    <>
      <div
        data-testid="unit-banner"
        className={cn(
          "flex w-full flex-col overflow-hidden rounded-2xl border-b-4 text-white lg:min-h-[118px] lg:flex-row lg:items-center lg:justify-between lg:gap-x-4 lg:p-4",
          theme.banner
        )}
      >
        <div className="flex min-h-[98px] items-center justify-between lg:min-h-0 lg:flex-1">
          <div className="min-w-0 flex-1 space-y-1 px-4 py-3 lg:space-y-1.5 lg:p-0">
            <p className="flex flex-wrap items-center gap-x-3 text-[15px] font-extrabold uppercase leading-6 tracking-wide">
              {label}
              {preview && (
                <span
                  data-testid="unit-preview"
                  className="rounded-lg bg-black/25 px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide"
                >
                  Preview
                </span>
              )}
            </p>
            <h3 className="text-[18px] font-extrabold leading-[22px] lg:text-[22px] lg:leading-[28px]">
              {title}
            </h3>
          </div>

          <div className="flex shrink-0 items-center self-stretch lg:self-center">
            {lessons.length > 0 && (
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                aria-label={`Open guidebook for ${label}`}
                data-testid="unit-guidebook"
                className="flex min-h-[44px] w-[56px] shrink-0 items-center justify-center self-stretch border-l-2 border-black/15 transition-[background-color] hover:bg-black/15 lg:hidden"
              >
                <NotebookText aria-hidden className="size-6" />
              </button>
            )}

            <div className="hidden items-center gap-x-2 lg:flex">
              {lessons.length > 0 && (
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={() => setGuideOpen(true)}
                  aria-label={
                    href ? `Guidebook for ${label}` : `Overview for ${label}`
                  }
                  className="flex h-[54px] gap-x-2 border-2 border-b-4 border-black/20 bg-transparent px-4 hover:bg-black/10 active:border-b-2 active:border-t-2"
                >
                  <NotebookText aria-hidden className="size-6" />
                  {href ? "Guidebook" : "Overview"}
                </Button>
              )}
              {href && (
                <Button
                  asChild
                  size="lg"
                  variant="secondary"
                  className="flex h-[54px] shrink-0 gap-x-2 border-2 border-b-4 border-black/25 bg-black/15 px-4 hover:bg-black/25 active:border-b-2 active:border-t-2"
                >
                  <Link href={href} prefetch>
                    <Play aria-hidden className="size-5 fill-current" />
                    Continue
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        {href && (
          <Link
            href={href}
            prefetch
            data-testid="unit-continue-mobile"
            aria-label={`Continue ${label}`}
            className="flex min-h-[44px] w-full items-center justify-center gap-x-2 border-t-2 border-black/15 bg-black/20 px-4 py-2 text-sm font-extrabold uppercase tracking-wide text-white transition-[background-color] hover:bg-black/30 lg:hidden"
          >
            <Play aria-hidden className="size-4 fill-current" />
            Continue
          </Link>
        )}
      </div>

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="max-w-[440px] rounded-[20px] p-6 sm:rounded-[20px]">
          <DialogHeader className="space-y-1 text-left">
            <p className="text-xs font-extrabold uppercase tracking-wide text-wolf">
              {label} · {doneCount} of {lessons.length} finished
            </p>
            <DialogTitle className="text-xl font-extrabold text-eel">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm font-semibold text-wolf">
              Every lesson in this unit is built on verified primary sources.
            </DialogDescription>
          </DialogHeader>

          <ul className="mt-2 space-y-2">
            {lessons.map((l) => {
              const locked = l.state === "locked";
              const complete = l.state === "complete";
              return (
                <li key={l.slug}>
                  {locked ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-swan bg-polar px-4 py-3 text-wolf">
                      <div className="flex items-center gap-3">
                        <Lock
                          aria-hidden
                          className="size-5 shrink-0 text-hare"
                        />
                        <span className="font-bold">
                          {l.slug} · {l.title}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold uppercase">
                        Locked
                      </span>
                    </div>
                  ) : (
                    <Link
                      href={`/lesson/${l.slug}`}
                      onClick={() => setGuideOpen(false)}
                      className="flex items-center justify-between gap-3 rounded-xl border-2 border-swan bg-card px-4 py-3 text-eel transition-[border-color] hover:border-brand-line hover:bg-brand-soft"
                    >
                      <div className="flex items-center gap-3">
                        {complete ? (
                          <Check
                            aria-hidden
                            className="size-5 shrink-0 stroke-[3] text-success"
                          />
                        ) : l.isCheckpoint ? (
                          <Crown
                            aria-hidden
                            className="size-5 shrink-0 text-sand-dark"
                          />
                        ) : (
                          <Play
                            aria-hidden
                            className="size-5 shrink-0 fill-current text-primary"
                          />
                        )}
                        <span className="font-bold">
                          {l.slug} · {l.title}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold uppercase text-primary">
                        {complete ? "Practise" : "Start"}
                      </span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
};
