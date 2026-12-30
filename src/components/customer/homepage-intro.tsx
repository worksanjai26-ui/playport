"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

let hasPlayedIntro = false;
export const INTRO_KEY = "pp-intro-seen";

type IntroStage = "enter" | "exit" | "done";

/**
 * Blank obsidian intro showing only the centered PlayPort logo and minimal
 * loading indicator before smoothly dissolving into the homepage.
 */
export function HomepageIntro({ children }: { children: React.ReactNode }) {
  const [stage, setStage] = useState<IntroStage>(() =>
    hasPlayedIntro ? "done" : "enter"
  );

  useEffect(() => {
    if (hasPlayedIntro) {
      return;
    }
    // Once per browser session: a reload or coming back later goes straight to the page.
    let seen = false;
    try {
      seen = sessionStorage.getItem(INTRO_KEY) === "1";
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* private mode */
    }
    if (seen) {
      hasPlayedIntro = true;
      const skip = window.setTimeout(() => setStage("done"), 0);
      return () => window.clearTimeout(skip);
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      hasPlayedIntro = true;
      const immediateTimer = window.setTimeout(() => setStage("done"), 0);
      return () => window.clearTimeout(immediateTimer);
    }

    // The page behind is ready by now, so the logo stays only until it has been up for a moment.
    // On a slow phone that moment has already passed, and it leaves at once.
    // Coming from inside the app (just signed in), it has only now appeared, so it gets its moment.
    const arrival = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const openedHere = arrival ? new URL(arrival.name).pathname === "/" : false;
    const stay = openedHere ? Math.max(0, 700 - performance.now()) : 400;
    const exitTimer = window.setTimeout(() => {
      setStage("exit");
    }, stay);

    const doneTimer = window.setTimeout(() => {
      hasPlayedIntro = true;
      setStage("done");
    }, stay + 300);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  return (
    <>
      {stage !== "done" && (
        <div
          aria-hidden="true"
          className="pp-intro fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#0A0A0D] select-none pointer-events-none"
          style={{
            opacity: stage === "exit" ? 0 : 1,
            transition: "opacity 250ms ease-out",
          }}
        >
          <div className="flex flex-col items-center px-6">
            <div className="animate-intro-logo relative h-56 w-56 sm:h-72 sm:w-72">
              <Image
                src="/images/brand/playport-logo-full.png"
                alt="PlayPort — Sports & Entertainment"
                fill
                sizes="(max-width: 640px) 224px, 288px"
                className="object-contain"
                priority
              />
            </div>

            {/* Minimal horizontal loading bar below the logo */}
            <div
              className="mt-3 h-[3px] w-44 overflow-hidden rounded-full bg-white/15"
              role="presentation"
            >
              <div className="animate-intro-loader-bar h-full w-full bg-brand" />
            </div>
          </div>
        </div>
      )}

      {/* Homepage dissolves cleanly into view */}
      <div
        className="pp-intro-content"
        style={{
          opacity: stage === "enter" ? 0 : 1,
          transition: "opacity 250ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </>
  );
}
