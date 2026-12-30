"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export interface MenuAnchor {
  top: number;
  bottom: number;
  right: number;
  /** Set to line the menu up with this left edge instead of the right one. */
  left?: number;
  /** Opens upwards. Left out: when the button is in the lower half of the screen. */
  up?: boolean;
}

/** Where a button is on screen, for opening a menu over it. */
export function anchorOf(el: Element): MenuAnchor {
  const { top, bottom, right } = el.getBoundingClientRect();
  return { top, bottom, right };
}

/** One row in a menu. */
export const menuRowClass =
  "flex min-h-10 w-full items-center gap-2.5 rounded-[14px] px-2.5 text-left text-sm font-semibold whitespace-nowrap text-black hover:bg-zinc-100 cursor-pointer [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:shrink-0";

/**
 * Every three-dots menu. It grows out of the button that opened it and covers it, so there's no
 * gap between them, and it's gone the moment it closes. `anchor` is where that button is on screen;
 * null closes the menu. Tap outside or press Escape to close.
 */
export function ExpandMenu({
  anchor,
  onClose,
  label,
  children,
}: {
  anchor: MenuAnchor | null;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
}) {
  const open = anchor !== null;
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onClose);
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!anchor) return null;

  // Buttons in the lower half of the screen open their menu upwards.
  const up = anchor.up ?? anchor.top > window.innerHeight / 2;
  const room = up ? anchor.bottom : window.innerHeight - anchor.top;

  // On <body>, so the header or card it opens from can't cut it off.
  return createPortal(
    <div className="m-0! fixed inset-0 z-[70]">
      <button type="button" aria-label="Close menu" tabIndex={-1} onClick={onClose} className="absolute inset-0 active:scale-100 cursor-default" />
      <div
        className="expand-menu-shadow absolute w-max min-w-36 max-w-[calc(100vw-24px)]"
        style={{
          ...(anchor.left === undefined
            ? { right: Math.max(12, document.documentElement.clientWidth - anchor.right) }
            : { left: Math.max(12, anchor.left) }),
          ...(up ? { bottom: window.innerHeight - anchor.bottom } : { top: anchor.top }),
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-label={label}
          tabIndex={-1}
          data-up={up || undefined}
          data-left={anchor.left !== undefined || undefined}
          className="expand-menu overflow-y-auto overscroll-contain rounded-[20px] bg-white p-1.5 outline-none"
          style={{ maxHeight: room - 12 }}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
