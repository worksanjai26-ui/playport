import { Check } from "lucide-react";

/** Verified badge: a solid orange circle with a white tick. */
export function VerifiedTick({ size = "sm", className = "" }: { size?: "sm" | "md"; className?: string }) {
  const box = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";
  const tick = size === "md" ? "h-2.5 w-2.5" : "h-2 w-2";
  return (
    <span
      role="img"
      aria-label="Verified"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-brand text-white ${box} ${className}`}
    >
      <Check className={tick} strokeWidth={4} aria-hidden="true" />
    </span>
  );
}
