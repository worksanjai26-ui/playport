"use client";

import { useEffect, useRef } from "react";

/**
 * Bottom toast with an Undo button. Auto-dismisses after `duration` ms
 * (the delete is final only then). Sits above the mobile bottom bar.
 */
export function UndoToast({
  message,
  onUndo,
  onExpire,
  duration = 5000,
}: {
  message: string;
  onUndo: () => void;
  onExpire: () => void;
  duration?: number;
}) {
  const expireRef = useRef(onExpire);
  useEffect(() => {
    expireRef.current = onExpire;
  }, [onExpire]);
  useEffect(() => {
    const t = setTimeout(() => expireRef.current(), duration);
    return () => clearTimeout(t);
  }, [message, duration]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-in fixed inset-x-4 bottom-20 z-[60] mx-auto flex max-w-md items-center gap-3 overflow-hidden rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-xl md:bottom-6"
    >
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="min-h-11 rounded-full bg-white px-3 text-sm font-bold text-brand hover:bg-brand-tint cursor-pointer"
      >
        Undo
      </button>
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-0.5 bg-white/80"
        style={{ animation: `undoTimer ${duration}ms linear forwards` }}
      />
    </div>
  );
}
