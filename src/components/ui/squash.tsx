"use client";

import { useState } from "react";

/** Plays a squash-and-stretch bounce on its child each time `active` flips (not on first render). */
export function Squash({ active, children }: { active: boolean; children: React.ReactNode }) {
  const [prev, setPrev] = useState(active);
  const [hits, setHits] = useState(0);
  if (prev !== active) {
    setPrev(active);
    setHits(hits + 1);
  }
  return (
    <span key={hits} className={`inline-flex ${hits > 0 && active ? "animate-squash" : ""}`}>
      {children}
    </span>
  );
}
