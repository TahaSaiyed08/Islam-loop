"use client";

import { useState } from "react";

import { Monitor, Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DAILY_GOAL_OPTIONS, DEFAULT_DAILY_GOAL_XP } from "@/lib/progress";
import { useHydrated } from "@/lib/use-hydrated";
import { useProgress } from "@/store/use-progress";
import { type ThemeMode, useTheme } from "@/store/use-theme";

const THEME_OPTIONS: { mode: ThemeMode; label: string; icon: typeof Sun }[] = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "System", icon: Monitor },
];

export function SettingsPanel() {
  const {
    ready,
    completed,
    points,
    streak,
    placement,
    dailyGoalXp,
    setDailyGoal,
    reset,
  } = useProgress();
  const { mode, setMode } = useTheme();
  const hydrated = useHydrated();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const activeGoal = ready ? dailyGoalXp : DEFAULT_DAILY_GOAL_XP;

  return (
    <div className="space-y-8" data-hydrated={hydrated}>
      <section
        className="rounded-2xl border-2 border-swan bg-card p-6"
        aria-labelledby="appearance"
      >
        <h2 id="appearance" className="text-xl font-extrabold text-eel">
          Appearance
        </h2>
        <p className="mt-1 text-wolf">
          Choose light mode, dark mode, or follow your device setting.
        </p>
        <div
          className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3"
          role="radiogroup"
          aria-label="Theme"
        >
          {THEME_OPTIONS.map(({ mode: value, label, icon: Icon }) => {
            const active = hydrated && mode === value;
            return (
              <Button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                variant={active ? "sidebarOutline" : "default"}
                data-testid={`theme-${value}`}
                className="h-12 gap-2"
                onClick={() => setMode(value)}
              >
                <Icon aria-hidden className="size-4 shrink-0" />
                {label}
              </Button>
            );
          })}
        </div>
      </section>

      <section
        className="rounded-2xl border-2 border-swan bg-card p-6"
        aria-labelledby="daily-goal"
      >
        <h2 id="daily-goal" className="text-xl font-extrabold text-eel">
          Daily goal
        </h2>
        <p className="mt-1 text-wolf">
          Choose how much XP to aim for each day in your Daily Quests.
        </p>
        <div
          className="mt-4 grid grid-cols-3 gap-3"
          role="radiogroup"
          aria-label="Daily goal"
        >
          {DAILY_GOAL_OPTIONS.map((xp) => {
            const active = activeGoal === xp;
            return (
              <Button
                key={xp}
                type="button"
                role="radio"
                aria-checked={active}
                variant={active ? "sidebarOutline" : "default"}
                data-testid={`daily-goal-${xp}`}
                className="h-12 min-h-[44px] px-2 sm:px-4"
                onClick={() => setDailyGoal(xp)}
              >
                {xp} XP
              </Button>
            );
          })}
        </div>
      </section>

      <section
        className="rounded-2xl border-2 border-swan bg-card p-6"
        aria-labelledby="saved"
      >
        <h2 id="saved" className="text-xl font-bold">
          Saved in this browser
        </h2>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-lg">
          <dt className="text-muted-foreground">Lessons finished</dt>
          <dd data-testid="stat-completed">{ready ? completed.length : 0}</dd>
          <dt className="text-muted-foreground">Points</dt>
          <dd data-testid="stat-points">{ready ? points : 0}</dd>
          <dt className="text-muted-foreground">Daily streak</dt>
          <dd data-testid="stat-streak">{ready ? streak : 0}</dd>
          <dt className="text-muted-foreground">Starting tier</dt>
          <dd data-testid="stat-placement">
            {ready && placement ? placement.startTier : 1}
          </dd>
          <dt className="text-muted-foreground">Daily XP goal</dt>
          <dd data-testid="stat-daily-goal">{activeGoal} XP</dd>
        </dl>
      </section>

      <section
        className="rounded-xl border bg-card p-6"
        aria-labelledby="reset"
      >
        <h2 id="reset" className="text-xl font-bold">
          Reset progress
        </h2>
        <p className="mt-2 text-muted-foreground">
          This clears finished lessons, points, your streak and your placement
          from this browser. It cannot be undone.
        </p>
        {!confirming ? (
          <Button
            variant="default"
            className="mt-4"
            onClick={() => {
              setDone(false);
              setConfirming(true);
            }}
            data-testid="reset-open"
          >
            Reset progress
          </Button>
        ) : (
          <div
            className="mt-4 rounded-lg border-2 border-danger/40 bg-danger-soft p-4"
            role="alertdialog"
            aria-labelledby="reset-q"
          >
            <p id="reset-q" className="font-semibold">
              Erase all progress on this device?
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button
                variant="danger"
                onClick={() => {
                  reset();
                  setConfirming(false);
                  setDone(true);
                }}
                data-testid="reset-confirm"
              >
                Yes, erase it
              </Button>
              <Button variant="default" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}
        {done && (
          <p
            className="mt-4 font-semibold text-success"
            role="status"
            data-testid="reset-done"
          >
            Progress cleared.
          </p>
        )}
      </section>
    </div>
  );
}
