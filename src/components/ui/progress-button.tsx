"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ProgressState = "idle" | "loading" | "success";

/**
 * Main action button that shows progress after it's pressed:
 * a spinner + moving bar while working, then a drawn checkmark when done.
 */
export function ProgressButton({
  state,
  idleLabel,
  loadingLabel,
  successLabel,
  disabled,
  className = "",
}: {
  state: ProgressState;
  idleLabel: React.ReactNode;
  loadingLabel: string;
  successLabel: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      type="submit"
      variant="accent"
      size="lg"
      aria-live="polite"
      aria-busy={state === "loading"}
      disabled={disabled || state !== "idle"}
      className={`relative w-full overflow-hidden text-sm font-bold disabled:opacity-100 ${
        disabled && state === "idle" ? "bg-zinc-200 text-zinc-600 shadow-none" : ""
      } ${state === "success" ? "bg-emerald-600 hover:bg-emerald-600" : ""} ${className}`}
    >
      {state === "loading" && (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {loadingLabel}
          <span className="absolute inset-x-0 bottom-0 h-1 overflow-hidden bg-white/25">
            <span className="block h-full w-1/3 animate-[progressSlide_1s_ease-in-out_infinite] bg-white" />
          </span>
        </>
      )}
      {state === "success" && (
        <>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
            <path className="check-path" d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {successLabel}
        </>
      )}
      {state === "idle" && idleLabel}
    </Button>
  );
}
