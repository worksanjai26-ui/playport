/**
 * Going back, the way a phone app does it: the page slides away to the right and the one
 * under it comes back. The browser doesn't animate history moves by itself, so this takes
 * a picture of the page, goes back, and lets the two slide past each other.
 */

import { startClosingSearch } from "@/lib/close-search";

const NAVIGATED = "pp-navigated";

/** Called by PageTransition once a new page is on screen. */
export function announceNavigation() {
  window.dispatchEvent(new Event(NAVIGATED));
}

/** Where the page now showing was last scrolled to (saved by MotionHelpers). */
export function savedScroll(): number {
  try {
    const store = JSON.parse(sessionStorage.getItem("pp-scroll") ?? "{}");
    return Number(store[window.location.pathname + window.location.search]) || 0;
  } catch {
    return 0;
  }
}

/** You've seen this page before, so its rows are simply there instead of fading in one by one again. */
export function skipEntrances() {
  for (const a of document.getAnimations()) {
    // Not the search bar that is still closing above the page.
    if (a.effect instanceof KeyframeEffect && a.effect.target?.closest(".search-closing")) continue;
    if (a instanceof CSSAnimation && Number.isFinite(Number(a.effect?.getComputedTiming().endTime))) a.finish();
  }
}

/** Following a link out of an open chat: the next page's bars slide in with it (see globals.css). */
export function leaveChat() {
  const root = document.documentElement;
  root.dataset.fromChat = "";
  const done = () => window.setTimeout(() => delete root.dataset.fromChat, 1500);
  window.addEventListener(NAVIGATED, done, { once: true });
}

/** `search`: closing a search, which has a motion of its own on every screen size (lib/close-search.ts). */
export function goBack(router: { back: () => void; push: (href: string) => void }, fallback: string, way: "back" | "search" = "back") {
  const root = document.documentElement;
  // Already on the way: a second tap would go back twice.
  if (root.dataset.nav === "search") return;
  const leave = () => (window.history.length > 1 ? router.back() : router.push(fallback));
  if (way === "search") {
    if (window.history.length <= 1) return leave();
    const arrived = startClosingSearch();
    const done = () => {
      window.clearTimeout(giveUp);
      window.removeEventListener(NAVIGATED, done);
      window.scrollTo({ top: savedScroll(), behavior: "instant" });
      skipEntrances();
      arrived(document.querySelector<HTMLElement>("[data-page]"));
    };
    const giveUp = window.setTimeout(done, 2000);
    window.addEventListener(NAVIGATED, done);
    // The motion is on screen before the work of drawing the other page begins.
    requestAnimationFrame(() => window.setTimeout(leave, 0));
    return;
  }
  // Laptops slide back too, from the pages that slid in (arenas, games, players).
  const everywhere = document.querySelector(".site-header[data-opened]") !== null;
  const animate =
    "startViewTransition" in document &&
    document.visibilityState === "visible" &&
    window.matchMedia(`${everywhere ? "" : "(max-width: 1023px) and "}(prefers-reduced-motion: no-preference)`).matches;
  if (!animate) return leave();

  root.dataset.nav = way;
  // Leaving an open chat, which covers the bars: the page under it comes back with its bars as one
  // picture, so they don't show over the chat while it slides away.
  if (window.matchMedia("(max-width: 767px)").matches && document.querySelector(".chat-page[data-covering]")) root.dataset.uncover = "";
  const transition = document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const done = () => {
          window.clearTimeout(giveUp);
          window.removeEventListener(NAVIGATED, done);
          // Put the page back where it was before the picture is taken, so it doesn't jump after.
          window.scrollTo({ top: savedScroll(), behavior: "instant" });
          skipEntrances();
          resolve();
        };
        // A slow page: stop holding the screen still and let it arrive on its own.
        const giveUp = window.setTimeout(done, 500);
        window.addEventListener(NAVIGATED, done);
        leave();
      })
  );
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).finally(() => {
    delete root.dataset.nav;
    delete root.dataset.uncover;
  });
}
