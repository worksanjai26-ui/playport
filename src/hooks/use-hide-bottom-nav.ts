"use client";

import { useEffect } from "react";

/**
 * Hides the mobile bottom navigation while `active` is true (UI/UX doc 5.2:
 * chats, composers and sheets). Several callers can hide it at once; it
 * returns when the last one releases it. The slide animation lives in
 * globals.css under `html[data-bottom-nav="hidden"]`.
 */
let hideCount = 0;

export function useHideBottomNav(active: boolean) {
  useEffect(() => {
    if (!active) return;
    hideCount += 1;
    document.documentElement.dataset.bottomNav = "hidden";
    return () => {
      hideCount -= 1;
      if (hideCount === 0) {
        delete document.documentElement.dataset.bottomNav;
      }
    };
  }, [active]);
}
