"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export type KidMood = "idle" | "thinking" | "celebrating" | "encouraging";
export type KidPose = "wave" | "book" | "cheer";

type KidCompanionProps = {
  mood?: KidMood;
  pose?: KidPose;
  /** Flip horizontally when placed on the right side of the path. */
  flip?: boolean;
  /** Allow tapping on /learn for a cheerful reaction bubble. */
  interactive?: boolean;
  /** Accent color for the kufi trim / book cover (defaults to brand teal). */
  accent?: string;
  className?: string;
  label?: string;
};

const ENCOURAGEMENTS = [
  "Keep going!",
  "You've got this!",
  "One step at a time!",
  "Ready to learn?",
] as const;

/**
 * Original Duolingo-style animated kid companion wearing an Islamic cap (kufi /
 * taqiyah), rendered in The Roadmap's brand palette with CSS keyframe motion
 * (breathing, blinking, waving, cheering) and full reduced-motion support.
 */
export function KidCompanion({
  mood = "idle",
  pose = "wave",
  flip = false,
  interactive = false,
  accent = "#14A3A3",
  className,
  label = "Animated companion wearing an Islamic cap",
}: KidCompanionProps) {
  const [cheering, setCheering] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    if (!cheering) return;
    const t = setTimeout(() => setCheering(false), 1800);
    return () => clearTimeout(t);
  }, [cheering]);

  const activeMood: KidMood = cheering ? "celebrating" : mood;
  const isCelebrating = activeMood === "celebrating";
  const isThinking = activeMood === "thinking";
  const isEncouraging = activeMood === "encouraging";

  const svg = (
    <svg
      viewBox="0 0 140 160"
      role={interactive ? undefined : "img"}
      aria-hidden={interactive ? true : undefined}
      aria-label={interactive ? undefined : label}
      className={cn(
        "overflow-visible select-none",
        flip && "-scale-x-100",
        className
      )}
    >
      {/* Ground shadow pad (matches Duolingo path character stance) */}
      <ellipse
        cx="70"
        cy="146"
        rx="34"
        ry="9"
        className="animate-kid-shadow fill-foreground"
      />

      {/* Sparkles when celebrating or cheering */}
      {(isCelebrating || pose === "cheer") && (
        <g aria-hidden>
          <path
            d="M22 32l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"
            fill="#F2A93B"
            className="animate-kid-sparkle"
            style={{ transformOrigin: "22px 42px" }}
          />
          <path
            d="M118 26l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4Z"
            fill={accent}
            className="animate-kid-sparkle"
            style={{ transformOrigin: "118px 34px", animationDelay: "0.35s" }}
          />
          <circle
            cx="110"
            cy="58"
            r="3.5"
            fill="#F2A93B"
            className="animate-kid-sparkle"
            style={{ transformOrigin: "110px 58px", animationDelay: "0.7s" }}
          />
        </g>
      )}

      {/* Animated character body group */}
      <g
        className={
          isCelebrating ? "animate-kid-jump" : "animate-kid-breathe"
        }
      >
        {/* Legs & shoes */}
        <rect x="53" y="122" width="12" height="20" rx="6" fill="#2A3B44" />
        <rect x="75" y="122" width="12" height="20" rx="6" fill="#2A3B44" />
        <ellipse cx="57" cy="142" rx="10" ry="5.5" fill="#8F5500" />
        <ellipse cx="83" cy="142" rx="10" ry="5.5" fill="#8F5500" />
        <ellipse cx="57" cy="140.5" rx="8" ry="3.5" fill="#C77700" />
        <ellipse cx="83" cy="140.5" rx="8" ry="3.5" fill="#C77700" />

        {/* Left arm */}
        {isCelebrating ? (
          <g>
            <path
              d="M46 95 C32 84 26 68 30 56"
              fill="none"
              stroke="#0B7C80"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="30" cy="54" r="6.5" fill="#D99B72" />
          </g>
        ) : pose === "book" ? (
          <g>
            <path
              d="M46 96 C38 106 44 114 56 112"
              fill="none"
              stroke="#0B7C80"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="57" cy="112" r="6" fill="#D99B72" />
          </g>
        ) : (
          <g>
            <path
              d="M46 96 C37 106 36 116 40 123"
              fill="none"
              stroke="#0B7C80"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="41" cy="124" r="6" fill="#D99B72" />
          </g>
        )}

        {/* Right arm (waving / cheering / holding book) */}
        {isCelebrating ? (
          <g>
            <path
              d="M94 95 C108 84 114 68 110 56"
              fill="none"
              stroke="#0B7C80"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="110" cy="54" r="6.5" fill="#D99B72" />
          </g>
        ) : pose === "book" ? (
          <g>
            <path
              d="M94 96 C102 106 96 114 84 112"
              fill="none"
              stroke="#0B7C80"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="83" cy="112" r="6" fill="#D99B72" />
          </g>
        ) : (
          <g className="animate-kid-wave">
            <path
              d="M94 96 C108 92 114 78 112 66"
              fill="none"
              stroke="#0B7C80"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle cx="112" cy="64" r="6.5" fill="#D99B72" />
          </g>
        )}

        {/* Tunic / Thobe torso */}
        <path
          d="M46 90 C46 84 54 81 70 81 C86 81 94 84 94 90 L98 124 C98 128 94 130 89 130 L51 130 C46 130 42 128 42 124 Z"
          fill="#0B7C80"
        />
        {/* Tunic front highlight */}
        <path
          d="M52 88 C52 84 59 82 70 82 C81 82 88 84 88 88 L91 124 L49 124 Z"
          fill={accent}
          opacity="0.35"
        />
        {/* Traditional collar & gold placket trim */}
        <path
          d="M61 82 L70 92 L79 82"
          fill="none"
          stroke="#F2A93B"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="70"
          y1="92"
          x2="70"
          y2="104"
          stroke="#F2A93B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Small open book when in reading pose */}
        {pose === "book" && !isCelebrating && (
          <g transform="translate(50 101)">
            <path
              d="M2 5 Q11 1 20 6 Q29 1 38 5 L38 22 Q29 18 20 23 Q11 18 2 22 Z"
              fill="#FFF8EC"
              stroke="#F2A93B"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <line
              x1="20"
              y1="6"
              x2="20"
              y2="23"
              stroke="#C98318"
              strokeWidth="2"
            />
          </g>
        )}

        {/* Neck */}
        <rect x="63" y="75" width="14" height="10" rx="5" fill="#C4845B" />

        {/* Head & Islamic Cap (Kufi / Taqiyah) group */}
        <g className={isThinking ? "animate-kid-tilt" : undefined}>
          {/* Ears */}
          <circle cx="43" cy="65" r="6.5" fill="#C4845B" />
          <circle cx="97" cy="65" r="6.5" fill="#C4845B" />

          {/* Rounded head */}
          <rect
            x="44"
            y="36"
            width="52"
            height="46"
            rx="24"
            fill="#D99B72"
          />

          {/* Hair peeking gently beneath the kufi sides */}
          <path
            d="M44 54 C44 43 52 38 70 38 C88 38 96 43 96 54 L94 56 C91 49 84 47 70 47 C56 47 49 49 46 56 Z"
            fill="#2B2320"
          />

          {/* Islamic Cap (Kufi / Taqiyah) */}
          <g>
            {/* Cap dome */}
            <path
              d="M45 47 C45 27 55 20 70 20 C85 20 95 27 95 47 Z"
              fill="#FFF8EC"
              stroke="#E5D5B8"
              strokeWidth="1.5"
            />
            {/* Cap soft top highlight */}
            <path
              d="M53 31 C58 24 64 23 70 23 C76 23 82 24 87 31"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.85"
            />
            {/* Cap embroidered teal & gold rim band */}
            <rect
              x="44"
              y="42"
              width="52"
              height="8.5"
              rx="4"
              fill="#0B7C80"
            />
            {/* Geometric diamond stitch accents on the kufi band */}
            <path
              d="M52 46.2 L55 43.8 L58 46.2 L55 48.6 Z M62 46.2 L65 43.8 L68 46.2 L65 48.6 Z M72 46.2 L75 43.8 L78 46.2 L75 48.6 Z M82 46.2 L85 43.8 L88 46.2 L85 48.6 Z"
              fill="#F2A93B"
            />
          </g>

          {/* Eyebrows */}
          <path
            d={
              isThinking
                ? "M54 57 Q59 54 64 56"
                : "M54 58 Q59 55 64 58"
            }
            fill="none"
            stroke="#2B2320"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d={
              isThinking
                ? "M76 55 Q81 52 86 56"
                : "M76 58 Q81 55 86 58"
            }
            fill="none"
            stroke="#2B2320"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Eyes (animated natural blink) */}
          <g className="animate-kid-blink">
            <ellipse cx="59" cy="65" rx="4.5" ry="5" fill="#231D1A" />
            <ellipse cx="81" cy="65" rx="4.5" ry="5" fill="#231D1A" />
            <circle cx="60.6" cy="63.4" r="1.7" fill="#FFFFFF" />
            <circle cx="82.6" cy="63.4" r="1.7" fill="#FFFFFF" />
          </g>

          {/* Rosy cheeks */}
          <ellipse cx="51" cy="71" rx="4" ry="2.2" fill="#E88474" opacity="0.45" />
          <ellipse cx="89" cy="71" rx="4" ry="2.2" fill="#E88474" opacity="0.45" />

          {/* Expressive mouth */}
          {isCelebrating ? (
            <path
              d="M61 72 Q70 82 79 72 Z"
              fill="#FFFFFF"
              stroke="#2B2320"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          ) : isThinking ? (
            <path
              d="M64 74 Q70 72 76 74"
              fill="none"
              stroke="#2B2320"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ) : isEncouraging ? (
            <path
              d="M63 73 Q70 78 77 73"
              fill="none"
              stroke="#2B2320"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M62 72 Q70 79 78 72"
              fill="none"
              stroke="#2B2320"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}
        </g>
      </g>
    </svg>
  );

  if (!interactive) return svg;

  return (
    <div className="relative flex flex-col items-center">
      {cheering && (
        <div
          role="status"
          className={`animate-duo-pop pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-xl border-2 border-swan bg-card px-3 py-1 text-xs font-extrabold text-eel shadow-sm ${
            flip ? "right-0 sm:right-auto" : "left-0 sm:left-auto"
          }`}
        >
          {ENCOURAGEMENTS[lineIndex]}
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setLineIndex((n) => (n + 1) % ENCOURAGEMENTS.length);
          setCheering(true);
        }}
        aria-label={label}
        data-testid="kid-companion"
        className="group rounded-2xl transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {svg}
      </button>
    </div>
  );
}
