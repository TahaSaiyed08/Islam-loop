"use client";

import { useEffect } from "react";

import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTheme } from "@/store/use-theme";

export function ThemeInit() {
  const init = useTheme((s) => s.init);
  useEffect(() => {
    init();
  }, [init]);
  return null;
}

type ThemeToggleProps = {
  compact?: boolean;
  className?: string;
};

export function ThemeToggle({ compact = false, className }: ThemeToggleProps) {
  const { mode, prefersDark, ready, toggle } = useTheme();
  const isDark =
    ready && (mode === "dark" || (mode === "system" && prefersDark));

  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon" : "default"}
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      data-testid="theme-toggle"
      className={cn(
        compact
          ? "size-11 shrink-0 rounded-xl text-wolf hover:bg-polar hover:text-eel"
          : "h-11 w-full justify-start gap-x-3 rounded-xl border-2 border-transparent px-4 text-sm font-extrabold uppercase tracking-wide text-wolf hover:bg-polar hover:text-eel",
        className
      )}
    >
      {isDark ? (
        <Sun aria-hidden className="size-5 shrink-0 text-sand" />
      ) : (
        <Moon
          aria-hidden
          className="size-5 shrink-0 text-brand dark:text-primary"
        />
      )}
      {!compact && <span>{isDark ? "Light mode" : "Dark mode"}</span>}
    </Button>
  );
}
