"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Put inside a section that links point at (such as /venues/x#book). When the page's loading
 * screen shows first, the section isn't there yet to scroll to, so it does it on arrival.
 */
export function HashLanding() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const section = ref.current?.parentElement;
    if (section?.id && window.location.hash === `#${section.id}`) section.scrollIntoView({ behavior: "instant" });
  }, []);
  return <span ref={ref} hidden />;
}
