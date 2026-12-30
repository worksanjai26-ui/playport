"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { goBack } from "@/lib/go-back";

/**
 * The one back button. Every screen uses this look, and `shared-back` tells the browser it is
 * the same button on both pages, so it stays perfectly still while the pages slide behind it.
 * Always put it at the header's spot: 16px from the left, 6px from the top (24px from 640px up).
 */
export const backButtonClass =
  "shared-back flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/5 bg-white/80 text-black shadow-sm backdrop-blur-xl cursor-pointer";

export function BackIcon() {
  // A chevron looks off-centre by its box, so it sits a touch to the left.
  return <ChevronLeft className="-ml-0.5 h-6 w-6" aria-hidden />;
}

/** Goes back if there is somewhere to go, otherwise to `fallback`. */
export function BackButton({ fallback = "/" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button type="button" onClick={() => goBack(router, fallback)} aria-label="Go back" className={backButtonClass}>
      <BackIcon />
    </button>
  );
}
