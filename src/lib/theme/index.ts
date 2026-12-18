/** Light/dark theme stored in localStorage and applied as `html.dark` (before paint, see layout). */
export type Theme = "light" | "dark";
export const THEME_KEY = "pp-theme";
const EVENT = "pp-theme-change";

/** Runs inline in <head> before first paint so there is no light flash for dark users. */
export const THEME_BOOT_SCRIPT = `(function(){try{if(sessionStorage.getItem("pp-intro-seen")==="1")document.documentElement.setAttribute("data-intro-seen","");}catch(e){}try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"){document.documentElement.classList.add("dark");var c=function(){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","#09090B");};c();document.addEventListener("DOMContentLoaded",c);}}catch(e){}})();`;

export function readTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.add("theme-transition");
  window.setTimeout(() => root.classList.remove("theme-transition"), 260);
  root.classList.toggle("dark", theme === "dark");
  // Address-bar colour follows the site theme, not the phone's.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#09090B" : "#FAFAFA");
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode: theme still applies for this visit */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeTheme(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}
