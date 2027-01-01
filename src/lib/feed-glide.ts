/**
 * Comments on laptops: the feed glides from the middle to the left as the comments come in beside it,
 * and back to the middle as they leave. The layout itself changes at once; this plays the move on top.
 */

const TIMING = { duration: 380, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const PANEL = "[data-comments-panel]";

export interface FeedSpot {
  left: number;
  width: number;
  /** A copy of the comments, left in their place to fade away once they have closed. */
  ghost: HTMLElement | null;
}

const columnOf = (card: HTMLElement) => card.closest<HTMLElement>("[data-feed-column]");

/** Before the change: where the feed is, and what the comments look like if they are closing. */
export function feedSpot(card: HTMLElement, closing: boolean): FeedSpot | null {
  const column = columnOf(card);
  if (!column || !window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)").matches) return null;
  const { left, width } = column.getBoundingClientRect();
  return { left, width, ghost: closing ? copyPanel() : null };
}

function copyPanel() {
  const panel = document.querySelector<HTMLElement>(PANEL);
  if (!panel) return null;
  const r = panel.getBoundingClientRect();
  const ghost = panel.cloneNode(true) as HTMLElement;
  ghost.removeAttribute("data-comments-panel");
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    margin: "0",
    zIndex: "30",
    animation: "none",
    pointerEvents: "none",
  });
  // Inside the full-screen moments viewer it has to sit in there too, or the viewer would cover it.
  (panel.closest("[role=dialog]") ?? document.body).append(ghost);
  const from = panel.querySelector("[data-comments-scroll]");
  const to = ghost.querySelector("[data-comments-scroll]");
  if (from && to) to.scrollTop = from.scrollTop;
  return ghost;
}

/** After the change, once `card` is back at its height on the screen. */
export function glideFeed(card: HTMLElement, before: FeedSpot) {
  const { ghost } = before;
  if (ghost) {
    const fade = ghost.animate([{}, { opacity: 0, transform: "translateX(32px)" }], { ...TIMING, duration: 160, fill: "forwards" });
    const gone = () => ghost.remove();
    fade.finished.then(gone, gone);
  }
  const column = columnOf(card);
  if (!column) return;
  const now = column.getBoundingClientRect();
  if (!now.width || (Math.abs(now.left - before.left) < 1 && Math.abs(now.width - before.width) < 1)) return;
  // It grows or shrinks around the top of the post you tapped, so that stays level.
  const origin = `0 ${card.getBoundingClientRect().top - now.top}px`;
  column.animate(
    [
      { transformOrigin: origin, transform: `translateX(${before.left - now.left}px) scale(${before.width / now.width})` },
      { transformOrigin: origin, transform: "none" },
    ],
    TIMING
  );
  document.querySelector<HTMLElement>(PANEL)?.animate([{ opacity: 0, transform: "translateX(32px)" }, {}], TIMING);
}
