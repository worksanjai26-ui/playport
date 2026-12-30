"use client";

import { useEffect, useLayoutEffect, useRef, ViewTransition } from "react";
import { usePathname } from "next/navigation";
import { announceNavigation, savedScroll, skipEntrances } from "@/lib/go-back";

/**
 * Phones: opening a page slides it in from the right over the one you were on.
 * Links marked transitionTypes={["swap"]} (the tabs and search) change in place instead.
 * The motion itself is in globals.css, under "PAGE CHANGES".
 */
const PUSH = { swap: "none", default: "page-push" };

/** The page before this one, and whether the phone's or browser's own Back button left it. */
let lastPath = "";
let popped = false;

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onPop = () => (popped = window.location.pathname !== lastPath);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useLayoutEffect(() => {
    // A new page starts at the top. Next.js skips this when a short loading screen shows first,
    // and the old page's scroll position would come back once the full page arrives.
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target) window.scrollTo({ top: 0, behavior: "instant" });
    // Going back, or to a tab, then returns to where you left it.
    announceNavigation();

    // Closed a search with the phone's own Back button: the page still comes up from the bottom.
    const closedSearch = popped && lastPath.endsWith("/search") && !document.documentElement.dataset.nav;
    popped = false;
    lastPath = pathname;
    if (!closedSearch || !page.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.scrollTo({ top: savedScroll(), behavior: "instant" });
    skipEntrances();
    const top = page.current.getBoundingClientRect().top;
    page.current.animate(
      [{ clipPath: `inset(${Math.max(0, window.innerHeight - top)}px 0 0)` }, { clipPath: `inset(${Math.max(0, -top)}px 0 0)` }],
      { duration: 280, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
    );
  }, [pathname]);
  return (
    <ViewTransition key={pathname} enter={PUSH} exit={PUSH} default="none">
      <div ref={page} className="flex-1 bg-background">{children}</div>
    </ViewTransition>
  );
}
