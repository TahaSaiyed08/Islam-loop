"use client";

import { CheckCircle2, Flame, Sparkles, Zap } from "lucide-react";

import { Progress } from "@/components/ui/progress";
import { DEFAULT_DAILY_GOAL_XP } from "@/lib/progress";
import { useProgress } from "@/store/use-progress";

export const DailyQuests = () => {
  const { ready, today, dailyGoalXp, streak } = useProgress();
  const xpToday = ready ? today.xp : 0;
  const lessonsToday = ready ? today.lessons : 0;
  const goalXp = ready ? dailyGoalXp : DEFAULT_DAILY_GOAL_XP;
  const streakCount = ready ? streak : 0;

  const quests = [
    {
      id: "xp",
      title: `Earn ${goalXp} XP`,
      current: Math.min(xpToday, goalXp),
      target: goalXp,
      icon: Zap,
      iconColor: "text-sand-dark",
    },
    {
      id: "lesson",
      title: "Complete 1 lesson",
      current: Math.min(lessonsToday, 1),
      target: 1,
      icon: Sparkles,
      iconColor: "text-primary",
    },
    {
      id: "streak",
      title: streakCount > 0 ? "Keep your daily streak" : "Start a daily streak",
      current: Math.min(streakCount, 1),
      target: 1,
      icon: Flame,
      iconColor: "text-[#8B5CF6]",
    },
  ];

  const allDone = quests.every((q) => q.current >= q.target);

  return (
    <div
      className="space-y-4 rounded-2xl border-2 border-swan bg-card p-5"
      data-testid="daily-quests"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[19px] font-extrabold leading-7 text-eel">
          Daily Quests
        </h3>
        {allDone && (
          <span className="animate-duo-pop rounded-lg bg-success-soft px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-success">
            All done!
          </span>
        )}
      </div>

      <ul className="space-y-4">
        {quests.map((q) => {
          const Icon = q.icon;
          const pct = Math.round((q.current / q.target) * 100);
          const complete = q.current >= q.target;

          return (
            <li
              key={q.id}
              data-testid={`daily-quest-${q.id}`}
              className="flex items-center gap-x-3"
            >
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-polar">
                {complete ? (
                  <CheckCircle2 aria-hidden className="size-7 text-primary" />
                ) : (
                  <Icon aria-hidden className={`size-7 ${q.iconColor}`} />
                )}
              </div>

              <div className="flex w-full flex-col gap-y-1.5">
                <div className="flex items-center justify-between text-sm font-extrabold text-eel">
                  <span>{q.title}</span>
                  <span className="font-mono text-xs text-wolf">
                    {q.current} / {q.target}
                  </span>
                </div>
                <Progress
                  value={pct}
                  className="h-[18px]"
                  indicatorClassName={complete ? "bg-brand" : "bg-sand"}
                  aria-label={q.title}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
