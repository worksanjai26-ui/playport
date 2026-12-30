/** The curve iPhone screens use: quick to start, long and soft to settle. */
export const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
export const GROW_MS = 440;
export const SHRINK_MS = 360;
export const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Hides the real photo while its flying copy is on screen. */
export const setHidden = (el: HTMLElement, on: boolean) => {
  el.style.visibility = on ? "hidden" : "";
};
export const cornerOf = (el: HTMLElement) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;

/**
 * Flies one photo between its square and its full size. The photo keeps its shape the whole
 * way (it is cropped, never stretched), and only transform and clip-path change, so the
 * phone's graphics chip does the work and nothing stutters.
 */
export function flyPhoto(
  src: string,
  square: DOMRect,
  corner: number,
  full: DOMRect,
  way: "grow" | "shrink"
) {
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  Object.assign(img.style, {
    position: "fixed",
    left: `${full.left}px`,
    top: `${full.top}px`,
    width: `${full.width}px`,
    height: `${full.height}px`,
    maxWidth: "none",
    objectFit: "cover",
    zIndex: "61",
    pointerEvents: "none",
    willChange: "transform, clip-path",
  });
  document.body.appendChild(img);

  // Small enough that the photo just covers the square, with the rest cropped away.
  const scale = Math.max(square.width / full.width, square.height / full.height);
  const cropX = (full.width - square.width / scale) / 2;
  const cropY = (full.height - square.height / scale) / 2;
  const dx = square.left + square.width / 2 - (full.left + full.width / 2);
  const dy = square.top + square.height / 2 - (full.top + full.height / 2);
  const small = {
    transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
    clipPath: `inset(${cropY}px ${cropX}px round ${corner / scale}px)`,
  };
  const big = { transform: "translate(0px, 0px) scale(1)", clipPath: "inset(0px 0px round 0px)" };
  const anim = img.animate(way === "grow" ? [small, big] : [big, small], {
    duration: way === "grow" ? GROW_MS : SHRINK_MS,
    easing: EASE,
    fill: "both",
  });
  return { done: anim.finished.catch(() => {}), remove: () => img.remove() };
}
