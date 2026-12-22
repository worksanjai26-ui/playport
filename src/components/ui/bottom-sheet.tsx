"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";

/**
 * App-style bottom sheet (UI/UX doc 7.5): drag handle, 20 px top radius,
 * dimmed backdrop, Escape / backdrop tap to close. Centred dialog on desktop.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useHideBottomNav(open);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 active:scale-100 cursor-default"
      />
      <div className="animate-sheet-up relative flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-[20px] bg-white pb-safe shadow-2xl sm:rounded-[20px]">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-zinc-300 sm:hidden" />
        <div className="flex items-center justify-between px-5 pt-3 pb-2">
          <h2 className="text-lg font-bold text-black">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-4">{children}</div>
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
      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold cursor-pointer ${
        selected
          ? "border-brand bg-brand text-white"
          : "border-black/10 bg-white text-black hover:border-zinc-400"
      }`}
    >
      {children}
    </button>
  );
}
