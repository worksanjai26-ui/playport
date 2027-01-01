"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FeedItem } from "@/types";
import { feedHref } from "@/lib/feed-link";

const SLIDE_MS = 5000;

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

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => setReduced(mq.matches);
    onMotion();
    mq.addEventListener("change", onMotion);
    const onScroll = () => {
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
      setIndex(best);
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
      <div
        ref={trackRef}
        onPointerDown={() => setHeld(true)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0"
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
                    onAnimationEnd={() => scrollToSlide((index + 1) % ads.length)}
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
