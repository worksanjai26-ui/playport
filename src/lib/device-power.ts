/**
 * Light mode for weak devices: `data-lite` on <html>. The pages and features stay the same;
 * globals.css ("LIGHT MODE") drops the costly finish there, such as glass blur.
 *
 * Two ways in:
 * 1. The boot script knows before the first paint: 2 GB of memory or less, 2 processor cores or
 *    less, or the phone's data saver is on.
 * 2. Browsers that don't tell (iPhones), and mid-range phones that struggle anyway: scrolling is
 *    timed, and a device that keeps dropping frames switches. It is remembered for 30 days.
 */
export const LITE_KEY = "pp-lite";
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;

/** Part of the inline script in <head>. Plain old JavaScript, as it also runs on old browsers. */
export const LITE_BOOT_SCRIPT = `(function(){try{var n=navigator,c=n.connection,l=(n.deviceMemory&&n.deviceMemory<=2)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2)||(c&&c.saveData);if(!l){try{l=Number(localStorage.getItem("${LITE_KEY}"))>Date.now()}catch(e){}}if(l)document.documentElement.setAttribute("data-lite","")}catch(e){}})();`;

export function isLite(): boolean {
  return document.documentElement.hasAttribute("data-lite");
}

export function savesData(): boolean {
  return Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
}

/** A frame this slow is a visible stutter. Above 33 ms, so a phone in battery saver (30 a second) is not "slow". */
const SLOW_FRAME_MS = 45;
/** The screen was off or the page was frozen: not a frame at all. */
const NOT_A_FRAME_MS = 400;
/** Judge a scroll once it has this many frames. */
const MIN_FRAMES = 20;

/** True when at least a quarter of the frames in a scroll were stutters. */
export function scrollWasSlow(frames: number[]): boolean {
  const real = frames.filter((ms) => ms < NOT_A_FRAME_MS);
  return real.length >= MIN_FRAMES && real.filter((ms) => ms > SLOW_FRAME_MS).length / real.length >= 0.25;
}

/**
 * Times the frames while the page is scrolled, and turns light mode on after three slow scrolls in a
 * row. Stops after a dozen scrolls that are fine, so a strong device isn't timed for the whole visit.
 */
export function watchScrolling(): () => void {
  if (isLite()) return () => {};
  let raf = 0;
  let last = 0;
  let lastScroll = 0;
  let frames: number[] = [];
  let slow = 0;
  let judged = 0;

  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", onScroll);
  };
  const judge = () => {
    if (frames.length < MIN_FRAMES) return;
    judged += 1;
    slow = scrollWasSlow(frames) ? slow + 1 : 0;
    if (slow >= 3) {
      document.documentElement.setAttribute("data-lite", "");
      try {
        localStorage.setItem(LITE_KEY, String(Date.now() + REMEMBER_MS));
      } catch {
        // Private mode: light for this visit only.
      }
      stop();
    } else if (judged >= 12 && slow === 0) stop();
  };
  const tick = (now: number) => {
    if (last) frames.push(now - last);
    last = now;
    if (now - lastScroll < 150) {
      raf = requestAnimationFrame(tick);
      return;
    }
    raf = 0;
    judge();
  };
  function onScroll() {
    lastScroll = performance.now();
    if (raf) return;
    frames = [];
    last = 0;
    raf = requestAnimationFrame(tick);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  return stop;
}
