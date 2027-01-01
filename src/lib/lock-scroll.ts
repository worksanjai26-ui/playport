/**
 * Keeps the page still behind a sheet or a full screen. Several can be open at once; the page moves
 * again when the last one closes. It is set on <html>: on <body> the browser makes the body its own
 * scroll box, which pulls the sticky top bar off the screen until the sheet closes.
 */
let locks = 0;

export function lockScroll(): () => void {
  const root = document.documentElement;
  if (locks === 0) {
    // Laptops: keep the scrollbar's space, so nothing shifts sideways.
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks > 0) return;
    root.style.overflow = "";
    root.style.scrollbarGutter = "";
  };
}
