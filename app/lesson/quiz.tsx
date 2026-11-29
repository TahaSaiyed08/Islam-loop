"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { BookOpen, Bookmark, Lightbulb } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMedia, useWindowSize } from "react-use";

const Confetti = dynamic(() => import("react-confetti"), { ssr: false });

import { KidCompanion } from "@/components/kid-companion";
import { PreviewBadge } from "@/components/preview-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { lessonToChallenges } from "@/lib/challenges";
import { passMark, type PlayableLesson } from "@/lib/content";
import {
  buildLessonHint,
  citation,
  CONFETTI_COLORS,
  POINTS_PER_CORRECT,
} from "@/lib/lesson-ui";
import { useHydrated } from "@/lib/use-hydrated";
import { cn } from "@/lib/utils";
import { useExitModal } from "@/store/use-exit-modal";
import { usePracticeModal } from "@/store/use-practice-modal";
import { useProgress } from "@/store/use-progress";

import { Challenge } from "./challenge";
import { Footer } from "./footer";
import { Header } from "./header";
import { QuestionBubble } from "./question-bubble";
import { ResultCard } from "./result-card";
import { SourceCard } from "./source-card";

type QuizProps = {
  lesson: PlayableLesson;
  nextSlug: string | null;
  tierName: string;
};

// Ported from sanidhyy/duolingo-clone (MIT): the same none/correct/wrong flow,
// onNext / onContinue, percentage bar and finish screen. Server actions, hearts,
// audio and the subscription are gone; progress goes to the ProgressStore, and a
// wrong answer shows the right one and moves on.
export const Quiz = ({ lesson, nextSlug, tierName }: QuizProps) => {
  const { width, height } = useWindowSize();
  const reduceMotion = useMedia("(prefers-reduced-motion: reduce)", false);
  const hydrated = useHydrated();
  const router = useRouter();

  const complete = useProgress((s) => s.completeLesson);
  const progressReady = useProgress((s) => s.ready);
  const alreadyDone = useProgress((s) => s.completed.includes(lesson.slug));
  const bookmarked = useProgress((s) => s.bookmarks.includes(lesson.slug));
  const toggleBookmark = useProgress((s) => s.toggleBookmark);
  const {
    open: openPracticeModal,
    close: closePracticeModal,
    isOpen: practiceOpen,
  } = usePracticeModal();
  const { close: closeExitModal, isOpen: exitOpen } = useExitModal();

  const challenges = useMemo(() => lessonToChallenges(lesson), [lesson]);
  const readableSources = useMemo(
    () => lesson.sources.filter((s) => s.role !== "family"),
    [lesson.sources]
  );
  const primarySource = useMemo(
    () =>
      readableSources.find((s) => s.role === "primary") ??
      readableSources[0] ??
      lesson.sources[0],
    [readableSources, lesson.sources]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number>();
  const [placed, setPlaced] = useState<number[]>([]);
  const [status, setStatus] = useState<"none" | "wrong" | "correct">("none");
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [combo, setCombo] = useState(0);
  const [peekOpen, setPeekOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);

  const practiceChecked = useRef(false);
  const recorded = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // A lesson that is already finished opens as practice.
  useEffect(() => {
    if (progressReady && !practiceChecked.current) {
      practiceChecked.current = true;
      if (alreadyDone) openPracticeModal();
    }
  }, [progressReady, alreadyDone, openPracticeModal]);

  useEffect(() => {
    return () => {
      closeExitModal();
      closePracticeModal();
    };
  }, [closeExitModal, closePracticeModal]);

  const challenge = challenges[activeIndex];
  const questions = challenges.filter((c) => c.type !== "SOURCE");
  const total = questions.length;
  const correctCount = Object.values(results).filter(Boolean).length;
  const points = correctCount * POINTS_PER_CORRECT;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 100;
  const hadMistake = correctCount < total;
  const passed = lesson.isCheckpoint ? correctCount >= passMark(total) : true;
  const percentage = challenge
    ? Math.round((activeIndex / challenges.length) * 100)
    : 100;

  // Record the finished lesson once.
  useEffect(() => {
    if (!challenge && !recorded.current) {
      recorded.current = true;
      if (passed) {
        complete(lesson.slug, points, { accuracy, hadMistake });
      }
    }
  }, [challenge, passed, complete, lesson.slug, points, accuracy, hadMistake]);

  useEffect(() => {
    headingRef.current?.focus();
  }, [activeIndex]);

  const onNext = () => {
    setPeekOpen(false);
    setHintOpen(false);
    setActiveIndex((current) => current + 1);
  };

  const reset = () => {
    setStatus("none");
    setSelectedOption(undefined);
    setPlaced([]);
    setPeekOpen(false);
    setHintOpen(false);
  };

  const onContinue = () => {
    if (!challenge || practiceOpen || exitOpen || peekOpen) return;

    if (challenge.type === "SOURCE") {
      onNext();
      return;
    }

    if (status !== "none") {
      onNext();
      reset();
      return;
    }

    let ok: boolean;
    if (challenge.type === "SELECT") {
      if (!selectedOption) return;
      ok = !!challenge.options.find((o) => o.id === selectedOption)?.correct;
    } else {
      if (placed.length !== challenge.items.length) return;
      ok = placed.every((idx, pos) => idx === pos);
    }
    setResults((r) => ({ ...r, [challenge.id]: ok }));
    setCombo((c) => (ok ? c + 1 : 0));
    setStatus(ok ? "correct" : "wrong");
  };

  const onPractice = () => {
    recorded.current = false;
    setResults({});
    setCombo(0);
    setActiveIndex(0);
    reset();
  };

  const familySources = lesson.sources.filter((s) => s.role === "family");
  const showFamilyNote =
    !!lesson.familyNote &&
    (!lesson.familyNote.trim().endsWith(":") || familySources.length > 0);
  const isSaved = hydrated && progressReady && bookmarked;

  if (!challenge) {
    return (
      <div
        className="flex min-h-screen flex-col"
        data-testid="lesson-player"
        data-hydrated={hydrated}
        data-lesson={lesson.slug}
      >
        {passed && !reduceMotion && (
          <Confetti
            recycle={false}
            numberOfPieces={500}
            colors={CONFETTI_COLORS}
            tweenDuration={10_000}
            width={width}
            height={height}
          />
        )}
        <main
          data-testid="lesson-done"
          className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-y-4 px-6 py-8 text-center lg:gap-y-8"
        >
          <KidCompanion
            mood={passed ? "celebrating" : "encouraging"}
            pose="cheer"
            className="size-[132px]"
          />

          <h1
            ref={headingRef}
            tabIndex={-1}
            className={`text-2xl font-extrabold outline-none lg:text-[32px] ${passed ? "text-[#C77700] dark:text-sand" : "text-eel"}`}
          >
            {lesson.isCheckpoint
              ? passed
                ? "Checkpoint passed"
                : "Not quite yet"
              : "Lesson complete!"}
          </h1>
          <p className="text-base text-wolf" data-testid="score">
            {correctCount} of {total} right on the first try.
            {lesson.isCheckpoint &&
              !passed &&
              ` You need ${passMark(total)} of ${total} to pass.`}
          </p>

          <div className="flex w-full items-center gap-x-4">
            <ResultCard variant="points" value={points} />
            <ResultCard
              variant="score"
              label={passed ? "Lesson complete" : "Pass mark"}
              value={
                passed
                  ? `${correctCount}/${total}`
                  : `${passMark(total)}/${total}`
              }
            />
          </div>

          <div className="w-full space-y-3 text-left">
            <h2 className="text-xl font-bold text-eel">In short</h2>
            <p className="text-base text-eel lg:text-lg">{lesson.summary}</p>
            {lesson.sources.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-swan bg-card p-3.5">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-wolf">
                    Verified quote
                  </p>
                  {primarySource && (
                    <p className="truncate text-sm font-semibold text-eel">
                      {citation(primarySource)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => toggleBookmark(lesson.slug)}
                  aria-pressed={isSaved}
                  aria-label={
                    isSaved
                      ? "Saved quote — remove bookmark"
                      : "Save quote — add bookmark"
                  }
                  data-testid="completion-bookmark"
                  className={cn(
                    "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold transition-[border-color]",
                    isSaved
                      ? "border-sand-line bg-sand-soft text-sand-ink"
                      : "border-swan bg-card text-wolf hover:bg-polar hover:text-eel"
                  )}
                >
                  <Bookmark
                    aria-hidden
                    className={cn("size-4", isSaved && "fill-current")}
                  />
                  <span>{isSaved ? "Saved quote" : "Save quote"}</span>
                </button>
              </div>
            )}
            {showFamilyNote && (
              <>
                <h2 className="pt-4 text-xl font-bold text-eel">
                  From the Prophet&apos;s family
                </h2>
                <p className="text-base text-eel lg:text-lg">
                  {lesson.familyNote}
                </p>
                {familySources.map((s, i) => (
                  <SourceCard key={i} source={s} />
                ))}
              </>
            )}
          </div>
        </main>

        <Footer
          status="completed"
          onCheck={() =>
            router.push(passed && nextSlug ? `/lesson/${nextSlug}` : "/learn")
          }
          onPractice={onPractice}
          practiceLabel={passed ? "Practise again" : "Try again"}
          doneLabel={
            passed
              ? nextSlug
                ? "Next lesson"
                : "Back to the path"
              : "Back to the path"
          }
        />
      </div>
    );
  }

  const title =
    challenge.type === "SOURCE" ? challenge.title : challenge.question;
  const disabled =
    challenge.type === "SELECT"
      ? !selectedOption
      : challenge.type === "ORDER"
        ? placed.length !== challenge.items.length
        : false;
  const explanation =
    challenge.type !== "SOURCE" && status !== "none"
      ? challenge.explanation
      : null;

  return (
    <div
      className="flex min-h-screen flex-col"
      data-testid="lesson-player"
      data-hydrated={hydrated}
      data-lesson={lesson.slug}
    >
      <Header percentage={percentage} combo={combo} />

      <main className="flex-1">
        <div className="flex h-full items-center justify-center">
          <div
            key={activeIndex}
            className="animate-duo-slide-up flex w-full flex-col gap-y-6 px-6 pb-8 pt-6 lg:min-h-[350px] lg:w-[600px] lg:gap-y-8 lg:px-0"
          >
            <div className="space-y-3">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold uppercase tracking-wide text-wolf">
                <span>
                  {tierName} · Lesson {lesson.slug}
                </span>
                {lesson.status === "PREVIEW" && <PreviewBadge />}
              </p>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-center text-2xl font-extrabold leading-tight text-eel outline-none focus-visible:ring-0 lg:text-start lg:text-[32px] lg:leading-[40px]"
              >
                {title}
              </h1>
              {challenge.type === "SOURCE" && challenge.objective && (
                <p className="text-base text-wolf lg:text-lg">
                  <strong className="font-semibold">{lesson.title}.</strong>{" "}
                  {challenge.objective}
                </p>
              )}
            </div>

            <div>
              {challenge.type === "SOURCE" && challenge.hook && (
                <QuestionBubble
                  question={challenge.hook}
                  mood={
                    status === "correct"
                      ? "celebrating"
                      : status === "wrong"
                        ? "encouraging"
                        : "thinking"
                  }
                />
              )}
              {challenge.type === "SOURCE" && challenge.note && (
                <p className="mb-6 text-base text-wolf">{challenge.note}</p>
              )}

              {challenge.type !== "SOURCE" && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  {readableSources.length > 0 && (
                    <Button
                      type="button"
                      variant="default"
                      size="sm"
                      className="min-h-11 gap-1.5"
                      onClick={() => setPeekOpen(true)}
                      data-testid="view-source-btn"
                    >
                      <BookOpen aria-hidden className="size-4" />
                      View source
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    className="min-h-11 gap-1.5"
                    aria-expanded={hintOpen}
                    onClick={() => setHintOpen((v) => !v)}
                    data-testid="hint-btn"
                  >
                    <Lightbulb aria-hidden className="size-4" />
                    Hint
                  </Button>
                </div>
              )}

              {challenge.type !== "SOURCE" && hintOpen && (
                <div
                  role="note"
                  data-testid="lesson-hint"
                  className="mb-4 rounded-xl border-2 border-sand-line bg-sand-soft p-3.5 text-left text-sm text-eel"
                >
                  <p className="text-xs font-extrabold uppercase tracking-wide text-sand-ink">
                    Gentle hint (no penalty)
                  </p>
                  <p className="mt-1">{buildLessonHint(lesson, challenge)}</p>
                </div>
              )}

              <Challenge
                challenge={challenge}
                status={status}
                disabled={peekOpen || exitOpen || practiceOpen}
                bookmarkSlug={
                  challenge.type === "SOURCE" ? lesson.slug : undefined
                }
                selectedOption={selectedOption}
                onSelect={(id) => status === "none" && setSelectedOption(id)}
                placed={placed}
                onPlace={(i) => {
                  if (status !== "none" || placed.includes(i)) return;
                  const nextPlaced = [...placed, i];
                  setPlaced(nextPlaced);
                  if (
                    challenge.type === "ORDER" &&
                    nextPlaced.length === challenge.items.length
                  ) {
                    requestAnimationFrame(() => {
                      document
                        .querySelector<HTMLButtonElement>(
                          '[data-testid="check"]'
                        )
                        ?.focus();
                    });
                  }
                }}
                onUnplace={(i) =>
                  status === "none" &&
                  setPlaced((p) => p.filter((x) => x !== i))
                }
              />

              {challenge.type === "SELECT" && status === "none" && (
                <p className="mt-4 hidden text-center text-xs font-bold text-wolf lg:block">
                  Tip: press 1–{challenge.options.length} to pick, Enter to
                  check
                </p>
              )}
            </div>
          </div>
        </div>
      </main>

      {readableSources.length > 0 && (
        <Dialog open={peekOpen} onOpenChange={setPeekOpen}>
          <DialogContent className="max-h-[85vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl p-5 sm:p-6">
            <DialogHeader>
              <DialogTitle>Verified source</DialogTitle>
              <DialogDescription>
                Re-read the passage without losing your place.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {readableSources.map((s, i) => (
                <div key={i} className="space-y-1.5">
                  {readableSources.length > 1 && (
                    <p className="text-xs font-extrabold uppercase tracking-wide text-wolf">
                      {s.role === "primary" ? "Primary source" : "Related text"}
                    </p>
                  )}
                  <SourceCard
                    source={s}
                    bookmarkSlug={i === 0 ? lesson.slug : undefined}
                  />
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}

      <Footer
        disabled={disabled}
        status={status}
        label={challenge.type === "SOURCE" ? "Continue" : "Check"}
        explanation={explanation}
        onCheck={onContinue}
      />
    </div>
  );
};
