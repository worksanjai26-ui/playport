"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Site-wide motion helpers, mounted once:
 * - Scroll memory: coming back to a page puts you where you left it.
 * - Doherty threshold: a navigation that takes longer than 400 ms shows a progress bar.
 */
export function MotionHelpers() {
  useScrollMemory();
  return <NavigationProgress />;
}

/** Pages you move between with the bottom tabs: always reopen where you left them. */
const TAB_PAGES = new Set(["/", "/explore", "/community", "/messages", "/profile", "/bookings"]);
const STORE_KEY = "pp-scroll";

function readScrollStore(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/**
 * Remembers how far down each page you were (for this visit). Going Back, or
 * returning to a bottom-tab page, scrolls you straight back there; any other
 * new page still opens at the top.
 */
function useScrollMemory() {
  const pathname = usePathname();
  const viaBack = useRef(false);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    const onPop = () => (viaBack.current = true);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const key = pathname + window.location.search;
    const store = readScrollStore();
    const target = store[key];
    const restore = typeof target === "number" && target > 0 && (viaBack.current || TAB_PAGES.has(pathname));
    viaBack.current = false;

    let tries = 0;
    let raf = 0;
    let settled = !restore;
    // The page may still be filling in: keep trying for a moment until it is tall enough.
    const tryRestore = () => {
      if (settled) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: Math.min(target!, max), behavior: "instant" as ScrollBehavior });
      if (max >= target! || ++tries > 40) settled = true;
      else raf = requestAnimationFrame(tryRestore);
    };
    if (restore) raf = requestAnimationFrame(tryRestore);

    // Stop fighting the user if they start scrolling themselves.
    const stop = () => (settled = true);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });

    let pending = 0;
    const save = () => {
      if (pending || !settled) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        const next = readScrollStore();
        next[key] = Math.round(window.scrollY);
        try {
          sessionStorage.setItem(STORE_KEY, JSON.stringify(next));
        } catch {
          // Storage full or blocked: just don't remember.
        }
      });
    };
    window.addEventListener("scroll", save, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      window.removeEventListener("scroll", save);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
    };
  }, [pathname]);
}

function NavigationProgress() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const timer = useRef<number | null>(null);

  if (lastPath !== pathname) {
    setLastPath(pathname);
    setVisible(false);
  }

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setVisible(true), 400);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-0.5" role="progressbar" aria-label="Loading page">
      <div className="nav-progress h-full bg-brand" />
    </div>
  );
}
