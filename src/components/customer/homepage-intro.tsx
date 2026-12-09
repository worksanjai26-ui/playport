"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

let hasPlayedIntro = false;

type IntroStage = "enter" | "exit" | "done";

/**
 * Full-viewport editorial brand intro that displays the centered PlayPort
 * emblem lockup and smoothly wipes open to reveal the homepage underneath.
 */
export function HomepageIntro({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<IntroStage>(() =>
    hasPlayedIntro ? "done" : "enter"
  );

  useEffect(() => {
    if (hasPlayedIntro) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      hasPlayedIntro = true;
      const immediateTimer = window.setTimeout(() => setStage("done"), 0);
      return () => window.clearTimeout(immediateTimer);
    }

    const exitTimer = window.setTimeout(() => {
      setStage("exit");
    }, 1250);

    const doneTimer = window.setTimeout(() => {
      hasPlayedIntro = true;
      setStage("done");
    }, 2080);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  function handleSkip() {
    hasPlayedIntro = true;
    setStage("done");
  }

  return (
    <>
      {stage !== "done" && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden bg-[#0A0A0D] select-none"
          style={{
            clipPath:
              stage === "exit" ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)",
            transition: "clip-path 800ms cubic-bezier(0.76, 0, 0.24, 1)",
          }}
        >
          {/* Architectural perimeter framing */}
          <div className="pointer-events-none absolute inset-5 border border-white/[0.06] sm:inset-8" />

          {/* Subtle top/bottom Blaze accent markers */}
          <div className="pointer-events-none absolute top-5 left-5 h-3 w-3 border-t-2 border-l-2 border-[#FF5500]/75 sm:top-8 sm:left-8" />
          <div className="pointer-events-none absolute top-5 right-5 h-3 w-3 border-t-2 border-r-2 border-[#FF5500]/75 sm:top-8 sm:right-8" />
          <div className="pointer-events-none absolute bottom-5 left-5 h-3 w-3 border-b-2 border-l-2 border-[#FF5500]/75 sm:bottom-8 sm:left-8" />
          <div className="pointer-events-none absolute bottom-5 right-5 h-3 w-3 border-b-2 border-r-2 border-[#FF5500]/75 sm:bottom-8 sm:right-8" />

          {/* Centered Brand Lockup */}
          <div
            className="relative flex flex-col items-center px-6"
            style={{
              opacity: stage === "exit" ? 0 : 1,
              transform:
                stage === "exit"
                  ? "translate3d(0, -18px, 0) scale(1.04)"
                  : "translate3d(0, 0, 0) scale(1)",
              transition:
                "opacity 520ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <div className="animate-intro-logo relative h-56 w-56 overflow-hidden sm:h-72 sm:w-72">
              <Image
                src="/images/brand/playport-logo-full.png"
                alt="PlayPort — Sports & Entertainment"
                fill
                sizes="(max-width: 640px) 224px, 288px"
                className="object-contain"
                priority
              />
              {/* Precision diagonal studio light sheen */}
              <div className="animate-intro-sheen pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent mix-blend-screen" />
            </div>

            {/* Razor-thin architectural progress beam */}
            <div className="mt-2 h-[2px] w-36 overflow-hidden rounded-full bg-white/10">
              <div className="animate-intro-line h-full w-full rounded-full bg-gradient-to-r from-[#FF5500] via-[#FF7A33] to-white" />
            </div>
          </div>

          {/* Discreet skip action */}
          <button
            type="button"
            onClick={handleSkip}
            className="absolute right-8 bottom-8 z-10 text-[11px] font-semibold uppercase tracking-[0.22em] text-zinc-500 transition-colors hover:text-white sm:right-12 sm:bottom-12"
          >
            Skip
          </button>
        </div>
      )}

      {/* Homepage enters cleanly underneath as the curtain lifts */}
      <div
        style={{
          transform:
            stage === "enter"
              ? "translate3d(0, 14px, 0) scale(1.015)"
              : "translate3d(0, 0, 0) scale(1)",
          transition: "transform 850ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </>
  );
}
