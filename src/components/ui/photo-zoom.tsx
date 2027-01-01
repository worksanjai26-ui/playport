"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { lockScroll } from "@/lib/lock-scroll";
import { readPlace, setPlace } from "@/lib/place";

const MOTION = { duration: 360, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "both" } as const;

/** A round photo opened big: it grows out of `origin`, the small one you tapped, and shrinks back into it. */
export function PhotoZoom({ src, label, origin, onClose }: { src: string; label: string; origin: HTMLElement; onClose: () => void }) {
  const photo = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [closing, setClosing] = useState(false);
  useHideBottomNav(!closing);
  // A quick second tap must not go back twice.
  const leaving = useRef(false);
  const done = useRef(onClose);
  useEffect(() => {
    done.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const el = photo.current;
    if (!el || !backdrop.current) return;
    const small = origin.getBoundingClientRect();
    const big = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth };
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing = { ...MOTION, duration: calm ? 0 : MOTION.duration, direction: closing ? "reverse" : "normal" } as const;
    // Played backwards to close, so its curve is turned around to still start quickly.
    const easing = closing ? "cubic-bezier(1, 0, 0.68, 0.28)" : MOTION.easing;
    const grow = el.animate(
      [{ transform: `translate(${small.left - big.left}px, ${small.top - big.top}px) scale(${small.width / big.width})` }, { transform: "none" }],
      { ...timing, easing }
    );
    const fade = backdrop.current.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, easing });
    // The small photo is the one that grew, so its place is empty meanwhile.
    const away = origin.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 0, fill: "both" });
    let live = true;
    if (closing) grow.finished.then(() => live && done.current()).catch(() => {});
    return () => {
      live = false;
      grow.cancel();
      fade.cancel();
      away.cancel();
    };
  }, [closing, origin]);

  function close() {
    if (leaving.current) return;
    leaving.current = true;
    window.history.back();
  }

  // The phone's Back button closes the photo, not the page.
  useEffect(() => {
    const unlock = lockScroll();
    closeButton.current?.focus({ preventScroll: true });
    if (!readPlace()?.photo) setPlace({ photo: true }, "push");
    const onPop = () => !readPlace()?.photo && setClosing(true);
    window.addEventListener("popstate", onPop);
    return () => {
      unlock();
      window.removeEventListener("popstate", onPop);
      origin.focus({ preventScroll: true });
    };
  }, [origin]);


  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={label} onClick={close} onKeyDown={(e) => e.key === "Escape" && close()} className="fixed inset-0 z-[70] flex cursor-pointer items-center justify-center">
      <div ref={backdrop} className="absolute inset-0 bg-background/95">
        <button
          type="button"
          ref={closeButton}
          aria-label="Close photo"
          className="absolute top-[max(0.375rem,env(safe-area-inset-top))] right-4 flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-black cursor-pointer sm:right-6 lg:top-4"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div ref={photo} className="relative aspect-square w-[min(80vw,65vh,420px)] origin-top-left overflow-hidden rounded-full bg-zinc-200">
        <Image src={src} alt={label} fill sizes="420px" unoptimized className="object-cover" />
      </div>
    </div>,
    document.body
  );
}
