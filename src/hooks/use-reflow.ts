"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Smooth reflow for lists that change when filters change. Mark items with
 * `data-reflow="<stable key>"` inside the container. When `key` changes, items that
 * stay glide from their old spot to the new one, and new items fade and grow in.
 * Skipped for people who turn off motion, and when `fresh` changes: that list is drawn anew.
 */
export function useReflow<T extends HTMLElement>(key: string, fresh = "") {
  const ref = useRef<T>(null);
  const last = useRef<Map<string, DOMRect>>(new Map());
  const lastKey = useRef(key);
  const lastFresh = useRef(fresh);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reflow]"));
    const now = new Map(items.map((el) => [el.dataset.reflow!, el.getBoundingClientRect()]));
    const changed = lastKey.current !== key;
    const before = last.current;
    last.current = now;
    lastKey.current = key;
    const redrawn = lastFresh.current !== fresh;
    lastFresh.current = fresh;
    if (redrawn || !changed || before.size === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const delta = (el: HTMLElement) => {
      const to = now.get(el.dataset.reflow!)!;
      const from = before.get(el.dataset.reflow!);
      return from ? { x: from.left - to.left, y: from.top - to.top } : null;
    };
    for (const el of items) {
      const own = delta(el);
      // An item inside another moving item (a card in a group) only adds its own part of the move.
      const parent = el.parentElement?.closest<HTMLElement>("[data-reflow]");
      const carried = parent && root.contains(parent) ? delta(parent) : null;
      if (own) {
        const dx = own.x - (carried?.x ?? 0);
        const dy = own.y - (carried?.y ?? 0);
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
        el.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
          { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
      } else {
        el.animate(
          [
            { opacity: 0, transform: "scale(0.96)" },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)", delay: 60, fill: "backwards" },
        );
      }
    }
  });

  return ref;
}
