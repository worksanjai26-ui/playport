import { useEffect, useEffectEvent } from "react";

const TAB_HOME = "pp-tab-home";

/** The bottom button of the page you're already on was tapped. */
export function announceTabHome() {
  window.dispatchEvent(new Event(TAB_HOME));
}

/** Runs when that happens, so the page can go back to its first section. */
export function useTabHome(reset: () => void) {
  const onHome = useEffectEvent(reset);
  useEffect(() => {
    const listener = () => onHome();
    window.addEventListener(TAB_HOME, listener);
    return () => window.removeEventListener(TAB_HOME, listener);
  }, []);
}
