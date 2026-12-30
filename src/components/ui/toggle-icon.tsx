"use client";

import { useState } from "react";
import { Bookmark, Heart } from "lucide-react";

/**
 * The heart and the bookmark, with their own animation when switched on. Only the icon
 * moves: the button and the number beside it stay still.
 * It plays when `active` turns on. For state read from the device after the page loads,
 * pass `taps` (how many times it was tapped on), so it doesn't play by itself on load.
 */
function useHits(active: boolean, taps?: number) {
  const [prev, setPrev] = useState(active);
  const [hits, setHits] = useState(0);
  if (prev !== active) {
    setPrev(active);
    if (active) setHits(hits + 1);
  }
  return taps ?? hits;
}

interface ToggleIconProps {
  active: boolean;
  taps?: number;
  className?: string;
}

/** Liked: the heart squeezes, bursts and settles in orange. */
export function LikeIcon({ active, taps, className = "h-4 w-4" }: ToggleIconProps) {
  const hits = useHits(active, taps);
  return (
    <span key={hits} className={`relative inline-flex ${active && hits > 0 ? "like-play" : ""}`}>
      <Heart className={`optical-heart ${className} ${active ? "fill-brand text-brand" : ""}`} />
    </span>
  );
}

/** Saved: the bookmark drops into place while it fills with orange from the bottom. */
export function SaveIcon({ active, taps, className = "h-4 w-4" }: ToggleIconProps) {
  const hits = useHits(active, taps);
  return (
    <span key={hits} className={`relative inline-flex ${active && hits > 0 ? "save-play" : ""}`}>
      <Bookmark className={`${className} ${active ? "text-brand" : ""}`} />
      {active && <Bookmark aria-hidden className={`save-fill absolute inset-0 fill-brand text-brand ${className}`} />}
    </span>
  );
}
