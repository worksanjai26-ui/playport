"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const arrowClass =
  "absolute top-[72px] z-[3] hidden h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-black shadow-md transition-opacity duration-200 hover:bg-zinc-50 cursor-pointer disabled:pointer-events-none disabled:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:flex";

/**
 * A row of cards that scrolls sideways. Phones swipe it; with a mouse, arrows over the
 * photos move one card at a time. An arrow shows only when there is more that way.
 */
export function CardRow({
  as = "div",
  label,
  className = "",
  children,
}: {
  as?: "div" | "ul";
  /** What the arrows move through, e.g. "Turf", for screen readers. */
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  const row = useRef<HTMLElement>(null);
  /** Where the row is heading while it glides, so quick clicks add up. */
  const heading = useRef<number | null>(null);
  const [more, setMore] = useState({ back: false, next: false });

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => {
      const back = el.scrollLeft > 4;
      const next = el.scrollLeft < el.scrollWidth - el.clientWidth - 4;
      setMore((m) => (m.back === back && m.next === next ? m : { back, next }));
    };
    const settled = () => {
      heading.current = null;
      check();
    };
    // Runs once when it starts watching, then when the row or its cards change size.
    const sizes = new ResizeObserver(check);
    const watch = () => {
      sizes.disconnect();
      sizes.observe(el);
      for (const card of el.children) sizes.observe(card);
    };
    const cards = new MutationObserver(watch);
    watch();
    cards.observe(el, { childList: true });
    el.addEventListener("scroll", check, { passive: true });
    el.addEventListener("scrollend", settled);
    return () => {
      sizes.disconnect();
      cards.disconnect();
      el.removeEventListener("scroll", check);
      el.removeEventListener("scrollend", settled);
    };
  }, []);

  function move(way: 1 | -1) {
    const el = row.current;
    if (!el || el.children.length < 2) return;
    const [a, b] = el.children;
    const step = b.getBoundingClientRect().left - a.getBoundingClientRect().left;
    const end = el.scrollWidth - el.clientWidth;
    const from = heading.current ?? el.scrollLeft;
    const left = Math.max(0, Math.min(end, (Math.round(from / step) + way) * step));
    heading.current = left;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left, behavior: still ? "instant" : "smooth" });
  }

  const Row = as;
  return (
    <div className="relative">
      <Row
        ref={row as Ref<HTMLDivElement & HTMLUListElement>}
        className={`-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overflow-y-hidden no-scrollbar px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 ${className}`}
      >
        {children}
      </Row>
      <button type="button" className={`${arrowClass} left-2`} disabled={!more.back} onClick={() => move(-1)} aria-label={`Previous in ${label}`}>
        <ChevronLeft className="h-5 w-5" />
      </button>
      <button type="button" className={`${arrowClass} right-2`} disabled={!more.next} onClick={() => move(1)} aria-label={`Next in ${label}`}>
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
