"use client";

import { useState } from "react";

/** What's under the bar on a search screen. It comes up from the bottom when search opens. */
export function SearchDrop({ children }: { children: React.ReactNode }) {
  // Coming back to search from a result already has its own motion, so this one stays out of the way.
  const [still] = useState(() => typeof document !== "undefined" && Boolean(document.documentElement.dataset.nav));
  return (
    <div className="search-results">
      <div className={still ? undefined : "animate-search-up"}>{children}</div>
    </div>
  );
}
