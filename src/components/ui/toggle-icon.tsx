"use client";

import { useId, useState, type CSSProperties } from "react";
import { Bookmark } from "lucide-react";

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

const HEART = "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";
/** Orange below a wavy top, wider than the heart so the waves can travel sideways. */
const LIQUID = "M-12 0q3-2.4 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0V30H-12Z";

/** The little hearts that float up when the heart is full: sideways, up, size, and when (ms). In the heart's own 24-unit space. */
const LITTLE_HEARTS = [
  [-9, -13, 0.3, 0],
  [3, -18, 0.36, 50],
  [10, -12, 0.26, 110],
  [-4, -17, 0.24, 170],
  [7, -19, 0.22, 230],
];

/** A heart that holds orange. `liquid` is off for an empty one. How it moves is in globals.css, under "LIKE AND SAVE". */
function HeartTank({ liquid, littleHearts, className }: { liquid: boolean; littleHearts?: boolean; className: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" overflow="visible" aria-hidden className={className}>
      {littleHearts &&
        LITTLE_HEARTS.map(([x, y, size, wait]) => (
          <g key={x} className="heart-little" style={{ "--x": `${x}px`, "--y": `${y}px`, "--wait": `${wait}ms` } as CSSProperties}>
            <path d={HEART} className="fill-brand" transform={`translate(${12 + x * 0.5} 6) scale(${size}) translate(-12 -12)`} />
          </g>
        ))}
      <clipPath id={id}>
        <path d={HEART} />
      </clipPath>
      <path d={HEART} className="heart-glass" stroke="none" />
      {liquid && (
        <g clipPath={`url(#${id})`}>
          <g className="heart-level">
            <path d={LIQUID} className="heart-wave fill-brand" />
          </g>
        </g>
      )}
      <path d={HEART} className="heart-edge" stroke="currentColor" />
    </svg>
  );
}

/** Liked: the heart fills up with orange from the bottom. Unliked: it drains out again. */
export function LikeIcon({ active, taps, className = "h-4 w-4" }: ToggleIconProps) {
  const [prev, setPrev] = useState(active);
  const [changes, setChanges] = useState(0);
  if (prev !== active) {
    setPrev(active);
    setChanges(changes + 1);
  }
  const moving = taps === undefined ? changes > 0 : taps > 0;
  return (
    <span key={changes} className={`optical-heart relative inline-flex ${moving ? (active ? "like-fill" : "like-drain") : ""}`}>
      <HeartTank liquid={active || moving} littleHearts={active && moving} className={`${className} ${active ? "text-brand" : ""}`} />
    </span>
  );
}

/** Double-tap on a photo: a big clear heart fills up at the spot that was tapped (x, y inside the photo), then leaves. */
export function LikeBurst({ x, y, onDone }: { x: number; y: number; onDone: () => void }) {
  return (
    <span
      className="photo-like-burst"
      style={{ "--tap-x": `${x}px`, "--tap-y": `${y}px` } as CSSProperties}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onDone();
      }}
      aria-hidden
    >
      <span className="like-fill">
        <HeartTank liquid littleHearts className="h-28 w-28 text-white" />
      </span>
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
