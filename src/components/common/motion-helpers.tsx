"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { usePresence } from "@/hooks/use-presence";
import { savesData, watchScrolling } from "@/lib/device-power";
import { warmPhotoTools } from "@/components/ui/lazy-photo";

/**
 * Site-wide motion helpers, mounted once:
 * - Scroll memory: coming back to a page puts you where you left it.
 * - Presence: says you're here, for "Active now" and "Last seen" in chats.
 * - Device power: a phone that keeps stuttering gets light mode (see lib/device-power).
 * - Doherty threshold: a navigation that takes longer than 400 ms shows a progress bar.
 */
export function MotionHelpers() {
  useScrollMemory();
  usePresence();
  useEffect(() => watchScrolling(), []);
  useEffect(() => {
    if (savesData()) return;
    const idle = window.setTimeout(warmPhotoTools, 4000);
    return () => window.clearTimeout(idle);
  }, []);
  return <NavigationProgress />;
}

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
 * refreshing, returns you there. Everything else, the bottom buttons included,
 * opens a page at the top.
 */
function useScrollMemory() {
  const pathname = usePathname();
  const viaBack = useRef(false);
  const shown = useRef(pathname);

  useEffect(() => {
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    // Closing a post or chat is a step back too, but not to another page.
    const onPop = () => (viaBack.current = window.location.pathname !== shown.current);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    // The first page of this visit: refreshed, or returned to from another site.
    const arrival = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const reloaded = shown.current === pathname && (arrival?.type === "reload" || arrival?.type === "back_forward");
    shown.current = pathname;
    const key = pathname + window.location.search;
    const store = readScrollStore();
    const target = store[key];
    const restore = typeof target === "number" && target > 0 && (viaBack.current || reloaded);
    viaBack.current = false;
    // Opened at the top, so forget the old spot, or Back would return to it later.
    if (!restore && target) {
      store[key] = 0;
      try {
        sessionStorage.setItem(STORE_KEY, JSON.stringify(store));
      } catch {
        // Storage full or blocked: just don't remember.
      }
    }

    const giveUp = performance.now() + 5000;
    let raf = 0;
    let settled = !restore;
    // The page may still be filling in: wait until it is tall enough to go back down to that spot.
    const tryRestore = () => {
      if (settled) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max < target! && performance.now() < giveUp) return void (raf = requestAnimationFrame(tryRestore));
      window.scrollTo({ top: Math.min(target!, max), behavior: "instant" as ScrollBehavior });
      settled = true;
    };
    if (restore) raf = requestAnimationFrame(tryRestore);

    // Stop fighting the user if they start scrolling themselves.
    const stop = () => (settled = true);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });

    // Written when the scrolling pauses or you leave, not on every frame: storage is slow on weak phones.
    let pending = 0;
    let spot: { key: string; top: number } | null = null;
    const write = () => {
      window.clearTimeout(pending);
      pending = 0;
      if (!spot) return;
      const next = readScrollStore();
      next[spot.key] = spot.top;
      spot = null;
      try {
        sessionStorage.setItem(STORE_KEY, JSON.stringify(next));
      } catch {
        // Storage full or blocked: just don't remember.
      }
    };
    const save = () => {
      // The next page is already here and starts at the top: that isn't where you left this one.
      if (!settled || window.location.pathname !== pathname) return;
      // Filters can change the address while you're on the page.
      spot = { key: pathname + window.location.search, top: Math.round(window.scrollY) };
      if (!pending) pending = window.setTimeout(write, 200);
    };
    window.addEventListener("scroll", save, { passive: true });
    window.addEventListener("pagehide", write);
    return () => {
      cancelAnimationFrame(raf);
      write();
      window.removeEventListener("pagehide", write);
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
