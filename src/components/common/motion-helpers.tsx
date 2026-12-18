"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Site-wide motion helpers, mounted once:
 * - Rubber band: horizontal rails stretch a little past their edges and spring back.
 * - Reveal with masks: `.reveal-mask` elements wipe in as they scroll into view.
 * - Doherty threshold: a navigation that takes longer than 400 ms shows a progress bar.
 */
export function MotionHelpers() {
  useRubberBand();
  useMaskReveal();
  return <NavigationProgress />;
}

function useRubberBand() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let el: HTMLElement | null = null;
    let startX = 0;
    let startY = 0;
    let decided: "x" | "y" | null = null;

    const onStart = (e: TouchEvent) => {
      const rail = (e.target as HTMLElement).closest<HTMLElement>(".mask-scroll-x");
      if (!rail || rail.scrollWidth <= rail.clientWidth) return;
      el = rail;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      decided = null;
      el.style.transition = "none";
    };
    const onMove = (e: TouchEvent) => {
      if (!el) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!decided && Math.hypot(dx, dy) > 6) decided = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (decided !== "x") return;
      const atStart = el.scrollLeft <= 0 && dx > 0;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && dx < 0;
      if (!atStart && !atEnd) {
        el.style.translate = "";
        return;
      }
      // iOS-style resistance: the further you pull, the less it moves.
      const d = el.clientWidth;
      const pull = (1 - 1 / ((Math.abs(dx) * 0.55) / d + 1)) * d * 0.5;
      el.dataset.rubberActive = "";
      el.style.translate = `${Math.sign(dx) * pull}px 0`;
    };
    const onEnd = () => {
      if (!el) return;
      const rail = el;
      rail.style.transition = "translate 520ms var(--ease-spring)";
      rail.style.translate = "0px 0";
      window.setTimeout(() => {
        rail.style.transition = "";
        rail.style.translate = "";
        delete rail.dataset.rubberActive;
      }, 540);
      el = null;
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, []);
}

function useMaskReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.revealed = "";
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    let frame = 0;
    const scan = () => {
      frame = 0;
      document.querySelectorAll<HTMLElement>(".reveal-mask:not([data-observed])").forEach((node) => {
        node.dataset.observed = "";
        // Already on screen when first seen: show as-is, never hide what the reader can see.
        if (!root.dataset.revealReady || node.getBoundingClientRect().top < window.innerHeight) {
          node.dataset.revealed = "";
        } else {
          io.observe(node);
        }
      });
      root.dataset.revealReady = "";
    };
    scan();
    const mo = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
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
