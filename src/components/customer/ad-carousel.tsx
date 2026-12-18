"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FeedItem } from "@/types";

/**
 * Home advertisement banner carousel (PRD H-1, UI/UX 7.3 "Ad banner"):
 * full-width 16:9 slides, "Ad" label, dot indicators, swipe or tap.
 * Auto-advances every 5 s unless the user prefers reduced motion.
 */
export function AdCarousel({ ads }: { ads: FeedItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function scrollToSlide(i: number) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
  }

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      setIndex(Math.round(track.scrollLeft / Math.max(track.clientWidth, 1)));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (ads.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const track = trackRef.current;
      if (!track) return;
      const current = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
      const next = (current + 1) % ads.length;
      track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [ads.length]);

  if (ads.length === 0) return null;

  return (
    <section aria-label="Featured" aria-roledescription="carousel">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory overflow-x-auto no-scrollbar rounded-xl"
      >
        {ads.map((ad, i) => (
          <Link
            key={ad.id}
            href={ad.cta_href}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${ads.length}: ${ad.title}`}
            className="relative aspect-[16/9] w-full shrink-0 snap-start overflow-hidden rounded-xl bg-black md:aspect-[5/2]"
          >
            <Image
              src={ad.image_url}
              alt={ad.title}
              fill
              priority={i === 0}
              sizes="(max-width: 768px) 100vw, 720px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <span className="absolute top-3 left-3 rounded-md bg-black/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              Ad
            </span>
            <div className="absolute inset-x-4 bottom-4">
              {ad.sponsor_name && (
                <p className="text-[11px] font-semibold text-brand truncate">
                  {ad.sponsor_name}
                </p>
              )}
              <p className="mt-0.5 text-lg font-bold leading-snug text-white line-clamp-2">
                {ad.title}
              </p>
              <span className="mt-2 inline-flex rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white">
                {ad.cta_label}
              </span>
            </div>
          </Link>
        ))}
      </div>

      {ads.length > 1 && (
        <div className="mt-2.5 flex justify-center gap-1.5">
          {ads.map((ad, i) => (
            <button
              key={ad.id}
              type="button"
              onClick={() => scrollToSlide(i)}
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                i === index ? "w-5 bg-black" : "w-1.5 bg-zinc-300"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
