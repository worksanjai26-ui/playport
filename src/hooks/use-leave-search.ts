"use client";

import { useRouter } from "next/navigation";
import { goBack } from "@/lib/go-back";

/** Closes a search screen: the page it was opened from comes back from below the search bar. */
export function useLeaveSearch(fallback = "/") {
  const router = useRouter();
  return () => goBack(router, fallback, "search");
}
