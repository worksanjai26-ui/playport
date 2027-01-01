/** How far to slide the microphone, in pixels, before it happens without letting go. */
export const CANCEL_AT = 72;
export const LOCK_AT = 56;
/** A slide shorter than this has no direction yet. */
const DECIDE_AT = 10;
/** To change direction, the new one must clearly lead. */
const CLEARLY = 1.5;

export type SlideWay = "left" | "up" | null;

/**
 * Which way the finger is going. A slide keeps its direction through a little drift, as thumbs do:
 * left still deletes when it rises a bit, and up still locks when it began a bit to the left.
 */
export function slideWay(x: number, y: number, way: SlideWay): SlideWay {
  const left = Math.max(0, -x);
  const up = Math.max(0, -y);
  if (Math.max(left, up) < DECIDE_AT) return null;
  if (way === "left") return up > left * CLEARLY ? "up" : "left";
  if (way === "up") return left > up * CLEARLY ? "left" : "up";
  return left >= up ? "left" : "up";
}

/** What letting go (or losing the touch) does: past halfway to the left deletes. */
export const letGoDeletes = (x: number, way: SlideWay) => way === "left" && -x >= CANCEL_AT / 2;
