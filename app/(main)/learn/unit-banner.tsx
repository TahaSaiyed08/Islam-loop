import { NotebookText } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import type { UnitTheme } from "@/lib/unit-theme";
import { cn } from "@/lib/utils";

type UnitBannerProps = {
  /** Small label above the title, e.g. "Tier 1 · Unit 1". */
  label: string;
  title: string;
  /** The lesson "Continue" opens; hidden when nothing in the unit is open. */
  href?: string;
  /** Any lesson in the unit is still under review. */
  preview?: boolean;
  theme: UnitTheme;
};

// Ported from sanidhyy/duolingo-clone (MIT): coloured banner with title and a
// Continue button. Colour comes from the unit theme; the label line and the
// guidebook-style outlined button follow the real app's banner.
export const UnitBanner = ({
  label,
  title,
  href,
  preview,
  theme,
}: UnitBannerProps) => {
  return (
    <div
      data-testid="unit-banner"
      className={cn(
        "flex min-h-[98px] w-full items-center justify-between overflow-hidden rounded-2xl border-b-4 text-white lg:min-h-[118px] lg:gap-x-4 lg:p-4",
        theme.banner
      )}
    >
      <div className="space-y-1 px-4 py-3 lg:space-y-1.5 lg:p-0">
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

      {href && (
        <>
          <Link
            href={href}
            prefetch
            aria-label={`Continue ${label}`}
            className="flex min-h-[44px] w-[56px] shrink-0 items-center justify-center self-stretch border-l-2 border-black/15 transition hover:bg-white/10 lg:hidden"
          >
            <NotebookText aria-hidden className="size-6" />
          </Link>

          <Link href={href} prefetch className="hidden shrink-0 lg:block">
            <Button
              size="lg"
              variant="secondary"
              tabIndex={-1}
              className="flex h-[54px] gap-x-3 border-2 border-b-4 border-black/20 bg-transparent px-4 hover:bg-white/10 active:border-b-2 active:border-t-2"
            >
              <NotebookText aria-hidden className="size-6" />
              Continue
            </Button>
          </Link>
        </>
      )}
    </div>
  );
};
