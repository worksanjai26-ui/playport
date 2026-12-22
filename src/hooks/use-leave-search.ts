"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const LEAVE_MS = 200;

/**
 * Back from a search screen with the opening animation played in reverse:
 * `leaving` flips the classes, then the page goes back once the motion ends.
 * With reduced motion it goes back straight away.
 */
export function useLeaveSearch(fallback = "/") {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  function leave() {
    if (leaving) return;
    const go = () => (window.history.length > 1 ? router.back() : router.push(fallback));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
    setLeaving(true);
    window.setTimeout(go, LEAVE_MS);
  }
  return { leaving, leave };
}
