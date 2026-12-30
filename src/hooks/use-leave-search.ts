"use client";

import { useRouter } from "next/navigation";
import { goBack } from "@/lib/go-back";

/** Closes a search screen: the page it was opened from rises back over it, from bottom to top. */
export function useLeaveSearch(fallback = "/") {
  const router = useRouter();
  return () => {
    // Puts the keyboard away first, so it doesn't push the page around while it rises.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    goBack(router, fallback, "search");
  };
}
