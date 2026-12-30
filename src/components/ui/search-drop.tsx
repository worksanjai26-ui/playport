"use client";

import { useState } from "react";

/** What's under the bar on a search screen. It unrolls from top to bottom when search opens. */
export function SearchDrop({ children }: { children: React.ReactNode }) {
  // Coming back to search from a result already has its own motion, so this one stays out of the way.
  const [still] = useState(() => typeof document !== "undefined" && Boolean(document.documentElement.dataset.nav));
  return <div className={still ? undefined : "animate-search-drop"}>{children}</div>;
}
