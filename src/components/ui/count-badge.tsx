"use client";

import { useState } from "react";

/**
 * An unread count that pops once each time it goes up (a new message arrived),
 * and stays still when it goes down or the page re-renders.
 */
export function CountBadge({ count, max = 9, className = "" }: { count: number; max?: number; className?: string }) {
  const [seen, setSeen] = useState(count);
  const [pops, setPops] = useState(0);
  if (count !== seen) {
    if (count > seen) setPops((p) => p + 1);
    setSeen(count);
  }
  if (count <= 0) return null;
  return (
    <span key={pops} className={`${pops > 0 ? "animate-badge-pop" : ""} ${className}`}>
      {count > max ? `${max}+` : count}
    </span>
  );
}
