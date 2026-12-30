"use client";

import { useEffect, useRef, useState } from "react";
import { setPlace, useRestorePlace } from "@/lib/place";

/** What you typed in a search box. Open a result and go Back, and your words are still there. */
export function useKeptText(initial = "") {
  const [text, setText] = useState(initial);
  useRestorePlace(({ q }) => {
    if (q !== undefined) setText(q);
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    let saved = false;
    const save = () => {
      if (!saved) setPlace({ q: text }, "replace");
      saved = true;
    };
    // Waits for a pause in typing, but never past the tap or Enter that opens a result.
    const timer = window.setTimeout(save, 300);
    window.addEventListener("pointerdown", save, true);
    window.addEventListener("keydown", save, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", save, true);
      window.removeEventListener("keydown", save, true);
    };
  }, [text]);
  return [text, setText] as const;
}
