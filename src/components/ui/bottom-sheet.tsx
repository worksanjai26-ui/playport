"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { lockScroll } from "@/lib/lock-scroll";

/**
 * App-style bottom sheet: springs up from the bottom, drag the handle down to close,
 * slides away when it closes. Dimmed backdrop, Escape or backdrop tap closes it.
 * A centred dialog that pops in on wider screens.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
  closeInstantly = false,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** For menus: no closing animation. */
  closeInstantly?: boolean;
  /** A wide panel on tablets and laptops, so a lot of choices fit without scrolling. */
  wide?: boolean;
}) {
  // Stay on screen while the close animation plays, then unmount.
  const [shown, setShown] = useState(open);
  const [closing, setClosing] = useState(false);
  if (open && (!shown || closing)) {
    setShown(true);
    setClosing(false);
  }
  if (!open && shown && !closing) {
    if (closeInstantly) setShown(false);
    else setClosing(true);
  }

  const panelRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; t: number; dy: number; v: number } | null>(null);

  useHideBottomNav(shown);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const unlock = lockScroll();
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!shown) return null;

  // Drag the top of the sheet down: it follows your finger, and a long or quick pull closes it.
  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType === "mouse" && window.matchMedia("(min-width: 640px)").matches) return;
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { y: e.clientY, t: performance.now(), dy: 0, v: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const panel = panelRef.current;
    if (panel) panel.style.transition = "none";
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    const panel = panelRef.current;
    if (!d || !panel) return;
    const now = performance.now();
    const raw = e.clientY - d.y;
    // Pulling up gives a little, then stops: the sheet is already fully open.
    const dy = raw < 0 ? raw / 6 : raw;
    d.v = (dy - d.dy) / Math.max(1, now - d.t);
    d.dy = dy;
    d.t = now;
    panel.style.transform = `translateY(${dy}px)`;
  }
  function onPointerUp() {
    const d = drag.current;
    const panel = panelRef.current;
    drag.current = null;
    if (!d || !panel) return;
    if (d.dy > Math.min(140, panel.offsetHeight * 0.3) || d.v > 0.6) {
      panel.style.setProperty("--sheet-drag", `${d.dy}px`);
      panel.style.transform = "";
      onClose();
      return;
    }
    // Not far enough: spring back up.
    panel.style.transition = "transform 420ms var(--spring-sheet)";
    panel.style.transform = "";
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="m-0! fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        data-closing={closing || undefined}
        className="sheet-backdrop absolute inset-0 bg-black/40 backdrop-blur-sm active:scale-100 cursor-default"
      />
      <div
        ref={panelRef}
        data-closing={closing || undefined}
        onAnimationEnd={(e) => {
          if (e.target !== e.currentTarget || !closing) return;
          setShown(false);
          setClosing(false);
        }}
        className={`sheet-panel relative flex max-h-[85dvh] short:max-h-[94dvh] w-full ${wide ? "max-w-lg sm:max-h-[94dvh] sm:max-w-3xl lg:max-w-[1080px]" : "max-w-lg"} flex-col rounded-t-[32px] bg-white pb-safe shadow-2xl sm:rounded-[32px]`}
      >
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="touch-none select-none"
        >
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-zinc-300 sm:hidden" />
          <div className="flex items-center justify-between px-5 pt-3 pb-2">
            <h2 className="text-lg font-bold text-black">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-11 w-11 -mr-2 items-center justify-center rounded-full hover:bg-zinc-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
        {footer && <div className="border-t border-black/10 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/** Selectable pill: white with grey border, orange with white text when selected. */
export function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-4 text-[13px] font-semibold cursor-pointer ${
        selected
          ? "border-brand bg-brand text-white"
          : "border-transparent bg-zinc-200/70 text-black hover:bg-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}
