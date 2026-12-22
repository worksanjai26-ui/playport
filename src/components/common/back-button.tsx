"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/** Round back button: goes back if there is somewhere to go, otherwise to `fallback`. */
export function BackButton({ fallback = "/" }: { fallback?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      aria-label="Go back"
      className="animate-back-in flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-black active:scale-95 transition-transform cursor-pointer"
    >
      <ArrowLeft className="h-5 w-5" />
    </button>
  );
}
