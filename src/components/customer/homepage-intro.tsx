"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

let hasPlayedIntro = false;
export const INTRO_KEY = "pp-intro-seen";

/** How long the logo is on screen, fade included. Matches `introLeave` in globals.css. */
const INTRO_MS = 950;

/**
 * The PlayPort logo for a moment when the app opens on Home. It sits in the layout, so it covers
 * the time Home needs to load instead of adding to it, and CSS fades it away by itself, so a slow
 * phone never waits for the page's code. Once per browser session: the boot script in the root
 * layout hides it before the first paint after that.
 */
export function HomepageIntro() {
  const pathname = usePathname();
  const [playing, setPlaying] = useState(() => !hasPlayedIntro && pathname === "/");

  useEffect(() => {
    if (!playing) return;
    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      /* private mode */
    }
    const timer = window.setTimeout(() => {
      hasPlayedIntro = true;
      setPlaying(false);
    }, INTRO_MS);
    return () => window.clearTimeout(timer);
  }, [playing]);

  if (!playing) return null;
  return (
    <div
      aria-hidden="true"
      className="pp-intro fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#0A0A0D] select-none pointer-events-none"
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
  );
}
