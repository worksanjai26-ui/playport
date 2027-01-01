"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { FeedItem } from "@/types";
import { feedHref } from "@/lib/feed-link";

const SLIDE_MS = 5000;

const arrow =
  "absolute top-1/2 z-[3] hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white text-black opacity-0 shadow-md transition-opacity duration-200 group-hover/ads:opacity-100 focus-visible:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:flex";

/** Which ad is in the middle of the row right now. */
function slideInView(track: HTMLElement) {
  const centre = track.scrollLeft + track.clientWidth / 2;
  let best = 0;
  let bestDist = Infinity;
  Array.from(track.children).forEach((el, i) => {
    const c = (el as HTMLElement).offsetLeft + (el as HTMLElement).clientWidth / 2;
    const d = Math.abs(c - centre);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

/**
 * Home advertisement banner carousel (PRD H-1, UI/UX 7.3 "Ad banner"):
 * slides with a gap between them (the next one peeks in), "Ad" label, and a
 * bar under the active dot that fills until the next ad. The fill drives the
 * auto-advance, so holding a slide pauses both. No auto-advance for reduced motion.
 */
export function AdCarousel({ ads }: { ads: FeedItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);
  /** Scrolled out of view: the ads wait instead of turning where nobody sees them. */
  const [away, setAway] = useState(false);

  function slideAt(i: number) {
    return trackRef.current?.children[i] as HTMLElement | undefined;
  }

  function scrollToSlide(i: number) {
    const track = trackRef.current;
    const slide = slideAt(i);
    if (!track || !slide) return;
    track.scrollTo({ left: slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2, behavior: "smooth" });
  }

  /** Puts the slides back in order after a loop, without anything moving on screen. */
  const settleRef = useRef<(() => void) | null>(null);
  /** Where the last click was heading, so a quick second click counts from there. */
  const goalRef = useRef<{ slide: number; until: number } | null>(null);

  /**
   * One ad on or back. Past either end it keeps going the same way: the ad from the other end is
   * moved next to this one, slid in, and then quietly put back where it belongs.
   */
  function step(by: 1 | -1) {
    settleRef.current?.();
    const track = trackRef.current;
    if (!track) return;
    const goal = goalRef.current;
    const at = goal && performance.now() < goal.until ? goal.slide : slideInView(track);
    const next = (at + by + ads.length) % ads.length;
    const from = slideAt(at);
    const to = slideAt(next);
    if (!from || !to || next === at) return;
    goalRef.current = { slide: next, until: performance.now() + 600 };
    if (next === at + by) return scrollToSlide(next);

    const jump = (slide: HTMLElement) =>
      track.scrollTo({ left: slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2, behavior: "instant" });
    track.style.scrollSnapType = "none";
    to.style.order = String(by);
    jump(from);
    let timer = 0;
    const settle = () => {
      window.clearTimeout(timer);
      track.removeEventListener("scrollend", settle);
      settleRef.current = null;
      to.style.order = "";
      jump(to);
      track.style.scrollSnapType = "";
    };
    settleRef.current = settle;
    track.scrollTo({ left: to.offsetLeft - (track.clientWidth - to.clientWidth) / 2, behavior: reduced ? "instant" : "smooth" });
    // The jump above can report its own end first, so listen from the next moment on.
    timer = window.setTimeout(() => {
      track.addEventListener("scrollend", settle);
      timer = window.setTimeout(settle, 900);
    }, 80);
  }

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReduced(mq.matches);
    onMotion();
    mq.addEventListener("change", onMotion);
    const onScroll = () => {
      setIndex(slideInView(track));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    const seen = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    seen.observe(track);
    return () => {
      seen.disconnect();
      track.removeEventListener("scroll", onScroll);
      mq.removeEventListener("change", onMotion);
    };
  }, []);

  if (ads.length === 0) return null;

  return (
    // The dots (18px with their gap) hang in the space below, so what follows sits as far from the
    // ad itself as any two sections do.
    <section aria-label="Featured" aria-roledescription="carousel" className={ads.length > 1 ? "-mb-4.5" : undefined}>
      <div className="group/ads relative">
      {/* With a mouse or touchpad the row can't be swiped: it would catch the page's own scroll
          whenever the pointer rests on the ad. The arrows move it instead. */}
      <div
        ref={trackRef}
        onPointerDown={() => {
          settleRef.current?.();
          goalRef.current = null;
          setHeld(true);
        }}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden no-scrollbar px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 [@media(hover:hover)_and_(pointer:fine)]:overflow-x-hidden"
      >
        {ads.map((ad, i) => (
          <Link
            key={ad.id}
            href={feedHref(ad)}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${ads.length}: ${ad.title}`}
            className="clean-corners relative peek-card aspect-[16/9] shrink-0 snap-center overflow-hidden rounded-2xl bg-zinc-900 md:aspect-[3/1] lg:aspect-[4/1] lg:w-full"
          >
            <Image
              src={ad.image_url}
              alt={ad.title}
              fill
              priority={i === 0}
              sizes="(max-width: 768px) 100vw, 720px"
              className="object-cover"
            />
            <div className="absolute -inset-px bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <span className="absolute top-2.5 left-2.5 rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
              Ad
            </span>
            {/* No button: the whole ad opens what it advertises. */}
            <div className="absolute inset-x-4 bottom-4 sm:inset-x-6 sm:bottom-5">
              {ad.sponsor_name && (
                <p className="text-xs font-semibold text-white/85 truncate">
                  {ad.sponsor_name}
                </p>
              )}
              <p className="mt-0.5 text-base font-bold leading-snug text-white line-clamp-2 min-[400px]:text-lg lg:text-2xl">
                {ad.title}
              </p>
            </div>
          </Link>
        ))}
      </div>
      {ads.length > 1 && (
        <>
          <button type="button" aria-label="Previous ad" onClick={() => step(-1)} className={`${arrow} left-3`}>
            <ChevronLeft className="-ml-0.5 h-5 w-5" aria-hidden />
          </button>
          <button type="button" aria-label="Next ad" onClick={() => step(1)} className={`${arrow} right-3`}>
            <ChevronRight className="-mr-0.5 h-5 w-5" aria-hidden />
          </button>
        </>
      )}
      </div>

      {ads.length > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {ads.map((ad, i) =>
            i === index ? (
              <span
                key={ad.id}
                role="progressbar"
                aria-label="Time until the next ad"
                className="relative h-1.5 w-12 overflow-hidden rounded-full bg-zinc-200"
              >
                {!reduced && (
                  <span
                    // Re-keyed per slide so the fill restarts from empty.
                    key={`fill-${index}`}
                    onAnimationEnd={() => step(1)}
                    style={{
                      animation: `pp-ad-fill ${SLIDE_MS}ms linear forwards`,
                      animationPlayState: held || away ? "paused" : "running",
                    }}
                    className="absolute inset-0 rounded-full bg-brand"
                  />
                )}
                {reduced && <span className="absolute inset-0 rounded-full bg-brand" />}
              </span>
            ) : (
              <button
                key={ad.id}
                type="button"
                onClick={() => scrollToSlide(i)}
                aria-label={`Show slide ${i + 1}`}
                className="h-1.5 w-4 rounded-full bg-zinc-300 transition-all cursor-pointer"
              />
            ),
          )}
        </div>
      )}
    </section>
  );
}
