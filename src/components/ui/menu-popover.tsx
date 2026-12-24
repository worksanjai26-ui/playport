"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Placement = { vertical: "down" | "up"; horizontal: "end" | "start"; maxHeight?: number };

/**
 * Small anchored menu (three-dots style).
 * - Origin-aware: opens below or above, left- or right-aligned, depending on
 *   where its button sits, and grows from that corner.
 * - Items stack in one after another (pass them as children; each child gets a delay).
 * - Closes on outside tap, Escape, item click, and any route change.
 */
export function MenuPopover({
  open,
  onClose,
  anchorRef,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  label: string;
  children: React.ReactNode;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const [placement, setPlacement] = useState<Placement>({ vertical: "down", horizontal: "end" });

  // Close whenever the page changes (fixes the menu staying open after navigating).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    closeRef.current();
  }, [pathname]);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const rect = anchorRef.current.getBoundingClientRect();
    const menuHeight = menuRef.current?.scrollHeight ?? 220;
    // The bottom tab bar covers part of the screen, so it doesn't count as free space.
    const nav = document.querySelector(".bottom-nav")?.getBoundingClientRect();
    const floor = nav && nav.height > 0 ? Math.min(nav.top, window.innerHeight) : window.innerHeight;
    const spaceBelow = floor - rect.bottom;
    const up = spaceBelow < menuHeight + 16 && rect.top > spaceBelow;
    setPlacement({
      vertical: up ? "up" : "down",
      // Short screens (a phone on its side): the menu scrolls instead of running off.
      maxHeight: Math.max(120, (up ? rect.top : spaceBelow) - 16),
      horizontal: rect.left + rect.width / 2 > window.innerWidth / 2 ? "end" : "start",
    });
  }, [open, anchorRef]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        anchorRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  const vertical = placement.vertical === "down" ? "top-full mt-2" : "bottom-full mb-2";
  const horizontal = placement.horizontal === "end" ? "right-0" : "left-0";
  const origin = `${placement.vertical === "down" ? "top" : "bottom"} ${
    placement.horizontal === "end" ? "right" : "left"
  }`;

  const items = Array.isArray(children) ? children.flat() : [children];

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      style={{ transformOrigin: origin, maxHeight: placement.maxHeight }}
      className={`animate-menu-pop absolute z-40 ${vertical} ${horizontal} w-56 overflow-y-auto overscroll-contain rounded-2xl border border-black/10 bg-white p-1.5 text-left shadow-layered-lg`}
      onClick={(e) => {
        // Any item click closes the menu straight away, before the next page loads.
        if ((e.target as HTMLElement).closest("a,button")) onClose();
      }}
    >
      {items.filter(Boolean).map((child, i) => (
        <div key={i} className="animate-stack-in" style={{ animationDelay: `${i * 35}ms` }}>
          {child}
        </div>
      ))}
    </div>
  );
}

export const menuItemClass =
  "flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-semibold text-black hover:bg-zinc-100 focus-visible:bg-zinc-100 focus-visible:outline-none cursor-pointer";
