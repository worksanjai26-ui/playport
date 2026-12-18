"use client";

import { useEffect, useRef } from "react";

/**
 * Reveal with a mask: content below the fold wipes up into view the first time it is scrolled to.
 * Content already on screen is never hidden. Runs only after hydration, so server HTML matches.
 */
export function Reveal({
  as: Tag = "div",
  className = "",
  children,
}: {
  as?: "div" | "h2" | "h3" | "section";
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return;
    el.dataset.pending = "";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          delete el.dataset.pending;
          io.disconnect();
        }
      },
      // A huge top margin counts anything already scrolled past as seen, so fast jumps never leave it hidden.
      { rootMargin: "100000px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as React.Ref<never>} className={`reveal-mask ${className}`}>
      {children}
    </Tag>
  );
}
