/**
 * Closing a search. It starts the moment you tap: a copy of the bar shrinks back into its round button
 * and the results fade, while the page under it is still on its way. Then that page comes down from
 * below the bar. Only sliding and fading, so it stays smooth while the page is being drawn.
 */

const CLOSE_MS = 320; // as long as a closing bar moves in globals.css
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const onScreen = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].find((el) => el.offsetWidth > 0 && !el.closest("[data-closing]"));

/** What's under the bar comes down from behind it. `page` is the whole page when it was away. */
export function revealBelowSearch(page?: HTMLElement | null) {
  if (calm()) return;
  page?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  // The first things after the bar, however deep the bar itself sits.
  let bar = onScreen(".search-round")?.parentElement ?? null;
  while (bar && !bar.nextElementSibling && bar !== page && bar.parentElement !== page) bar = bar.parentElement;
  for (let el = bar?.nextElementSibling; el; el = el.nextElementSibling) {
    el.animate([{ transform: "translateY(-28px)", ...(!page && { opacity: 0 }) }, { transform: "none", ...(!page && { opacity: 1 }) }], {
      duration: 340,
      easing: "cubic-bezier(0.25, 0.8, 0.35, 1)",
    });
  }
}

/** Starts the closing motion. Call the function it returns once the page is back. */
export function startClosingSearch(): (page?: HTMLElement | null) => void {
  const root = document.documentElement;
  // Puts the keyboard away first, so it doesn't push the page around.
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  if (calm()) return () => {};

  root.dataset.nav = "search"; // the real bar and the real tabs wait while the copy moves
  onScreen(".search-results > div")?.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(24px)" }], {
    duration: 110,
    easing: "ease-in",
    fill: "forwards",
  });

  const bar = onScreen(".search-bar");
  let copy: HTMLElement | null = null;
  if (bar) {
    const { left, top, width, height } = bar.getBoundingClientRect();
    copy = document.createElement("div");
    copy.className = "search-closing";
    copy.inert = true;
    copy.setAttribute("aria-hidden", "true");
    Object.assign(copy.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    const picture = bar.cloneNode(true) as HTMLElement;
    picture.removeAttribute("data-opening");
    picture.dataset.closing = "";
    copy.append(picture);
    document.body.append(copy);
  }

  const shrunk = new Promise((r) => window.setTimeout(r, copy ? CLOSE_MS : 0));
  return (page) => {
    revealBelowSearch(page);
    const round = onScreen(".search-round")?.getBoundingClientRect();
    if (copy && round) {
      // The page can come back scrolled a little differently: end where the button really is.
      const box = copy.getBoundingClientRect();
      const x = round.right - box.right;
      const y = round.top + round.height / 2 - (box.top + box.height / 2);
      if (Math.abs(x) > 1 || Math.abs(y) > 1) copy.animate({ transform: `translate(${x}px, ${y}px)` }, { duration: 200, easing: "ease-out", fill: "forwards" });
    }
    void shrunk.then(() => {
      delete root.dataset.nav;
      if (!copy) return;
      const fade = copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: "forwards" });
      fade.onfinish = fade.oncancel = () => copy.remove();
    });
  };
}
