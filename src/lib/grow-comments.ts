import { cornerOf, EASE, GROW_MS, reduceMotion, SHRINK_MS } from "@/lib/fly-photo";

/** The full-screen text and the card's own text change places: one is gone before the other shows, so they never overlap. */
const LEAVE = { duration: 50, easing: "linear" };
const ARRIVE = { duration: 60, delay: 50, easing: "linear" };

/**
 * Turns a post's card into its full-screen comments, or back again. The card's own edges stretch
 * to the edges of the screen, its description glides to the top and opens out in full, and its
 * comments glide to their place in the list, so it never looks like another page opening.
 * The card and the full screen wrap their text differently, so the two versions travel together
 * and swap right at the start: what lands is exactly what stays.
 */
export function growComments(screen: HTMLElement, postId: string, way: "grow" | "shrink") {
  const grow = way === "grow";
  const card = document.querySelector<HTMLElement>(`[data-comments-post="${CSS.escape(postId)}"]`);
  const running: Animation[] = [];
  const play = (el: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions = {}) => {
    if (el) running.push(el.animate(grow ? frames : [...frames].reverse(), { duration: grow ? GROW_MS : SHRINK_MS, easing: EASE, fill: "both", ...options }));
  };
  const faded: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
  let copy: HTMLElement | null = null;

  if (!card || reduceMotion()) {
    play(screen, faded, { duration: 160, easing: "ease-out" });
  } else {
    const box = screen.getBoundingClientRect();
    const from = card.getBoundingClientRect();
    // The part of the card you can see: it may be tucked under the top bar.
    const edge = card.closest("[data-post-scroller]")?.getBoundingClientRect().top ?? document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
    const top = Math.max(from.top, edge, box.top) - box.top;
    const bottom = Math.max(0, box.bottom - from.bottom);
    play(screen, [
      { clipPath: `inset(${top}px ${Math.max(0, box.right - from.right)}px ${bottom}px ${Math.max(0, from.left - box.left)}px round ${cornerOf(card)}px)` },
      { clipPath: "inset(0px 0px 0px 0px round 0px)" },
    ]);
    screen.querySelectorAll("[data-comments-top]").forEach((el) => play(el, faded, grow ? { duration: 240, delay: 120, easing: "ease-out" } : { duration: 120, easing: "ease-out" }));

    const scrolled = (screen.querySelector("[data-comments-scroll]")?.scrollTop ?? 0) >= 1;
    const list = screen.querySelector<HTMLElement>("[data-comments-list]");
    const start = card.querySelector("[data-card-comments] img")?.getBoundingClientRect();
    const end = list?.querySelector("[data-comment] img")?.getBoundingClientRect();
    // Scrolled down on the way back: other comments are showing, so those fade instead of gliding.
    const glide = Boolean(list && start && end && !scrolled);
    if (glide) play(list, [{ transform: `translate(${start!.left - end!.left}px, ${start!.top - end!.top}px)` }, { transform: "none" }]);
    else play(list, faded, { duration: grow ? 240 : 160, easing: "ease-out" });

    // The description moves from the card to the top, and the lines the card cut off open up.
    const caption = screen.querySelector<HTMLElement>("[data-comments-caption]");
    const small = card.querySelector("[data-card-caption]")?.getBoundingClientRect();
    const full = caption?.getBoundingClientRect();
    const move = Boolean(caption && small && full && !scrolled);
    if (move) {
      play(caption, [
        { transform: `translate(${small!.left - full!.left}px, ${small!.top - full!.top}px)`, clipPath: `inset(0px 0px ${Math.max(0, full!.height - small!.height)}px 0px)` },
        { transform: "none", clipPath: "inset(0px 0px 0px 0px)" },
      ]);
    } else play(caption, faded, { duration: grow ? 240 : 160, easing: "ease-out" });

    // The full-screen text gives way to the card's own on the way back, and takes over from it on the way in.
    play(screen.querySelector("[data-comments-scroll]"), faded, grow ? ARRIVE : LEAVE);

    // A copy of the card on top: its photo and buttons fade, its description and comments travel.
    copy = card.cloneNode(true) as HTMLElement;
    copy.removeAttribute("data-comments-post");
    copy.setAttribute("aria-hidden", "true");
    copy.inert = true;
    Object.assign(copy.style, {
      position: "fixed",
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      zIndex: "20",
      background: "none",
      boxShadow: "none",
      pointerEvents: "none",
      // Its text starts outside the card's edges; the screen's own shape does the trimming.
      overflow: "visible",
      borderColor: "transparent",
    });
    screen.appendChild(copy);
    const gone: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }];
    const travelling = new Set<Element>();
    const travel = (selector: string, x: number, y: number) => {
      const part = copy!.querySelector(selector);
      if (!part) return;
      travelling.add(part);
      play(part, [{ transform: "none" }, { transform: `translate(${x}px, ${y}px)` }]);
      play(part, gone, grow ? LEAVE : ARRIVE);
    };
    if (move) travel("[data-card-caption]", full!.left - small!.left, full!.top - small!.top);
    if (glide) travel("[data-card-comments]", end!.left - start!.left, end!.top - start!.top);
    const body = copy.lastElementChild;
    for (const part of [...copy.children].flatMap((el) => (el === body ? [...el.children] : [el]))) {
      if (!travelling.has(part)) play(part, gone, { duration: 130, delay: grow ? 0 : SHRINK_MS - 130, easing: "linear" });
    }
  }

  function tidy() {
    running.forEach((a) => a.cancel());
    copy?.remove();
  }
  // Never waits much longer than the animation itself, even on a phone that drops frames.
  const done = Promise.race([
    Promise.all(running.map((a) => a.finished)).catch(() => {}),
    new Promise((r) => window.setTimeout(r, (grow ? GROW_MS : SHRINK_MS) + 120)),
  ]);
  return { done, tidy };
}
