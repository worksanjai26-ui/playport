"use client";

import { useState } from "react";

/**
 * Text cut to `lines` lines with a "more" / "less" toggle, which shows only
 * when the text really is longer than that.
 */
export function ExpandableText({
  text,
  lines = 3,
  className = "",
}: {
  text: string;
  lines?: 2 | 3 | 4;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  const clampClass = { 2: "line-clamp-2", 3: "line-clamp-3", 4: "line-clamp-4" }[lines];

  function measure(el: HTMLParagraphElement | null) {
    if (!el || expanded) return;
    const cut = el.scrollHeight > el.clientHeight + 1;
    if (cut !== clamped) setClamped(cut);
  }

  return (
    <>
      <p ref={measure} className={`whitespace-pre-line ${expanded ? "" : clampClass} ${className}`}>
        {text}
      </p>
      {(clamped || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="block text-sm font-medium text-zinc-500 hover:text-black cursor-pointer"
        >
          {expanded ? "less" : "more"}
        </button>
      )}
    </>
  );
}
