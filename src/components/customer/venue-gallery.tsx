"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Images, Share, X } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";

/** How many small photos show under the big one before the rest fold into a "+N" tile. */
const SHOWN_THUMBS = 3;

/**
 * Arena photos: one big photo, a row of small photos under it to pick
 * from (the last one says "+N" when there are more), and a Share button
 * on the right. Swipe the big photo to move between photos; tap "+N" (or the
 * photo count) to see them all full screen.
 */
export function VenueGallery({
  images,
  venueName,
}: {
  images: string[];
  venueId?: string;
  venueName: string;
}) {
  const photos = images.length > 0 ? images : ["/images/athletes/other-arena.jpg"];
  const [index, setIndex] = useState(0);
  const [allOpen, setAllOpen] = useState(false);
  const touchX = useRef<number | null>(null);
  const many = photos.length > 1;

  const overflow = photos.length > SHOWN_THUMBS + 1;
  const thumbs = overflow ? photos.slice(0, SHOWN_THUMBS) : photos;
  const extra = photos.length - SHOWN_THUMBS;

  function step(dir: number) {
    setIndex((i) => (i + dir + photos.length) % photos.length);
  }

  // Share opens PlayPort's own sheet: send it to people first, other apps below.
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  function share() {
    setShareItem({ title: "Share arena", text: venueName, path: window.location.pathname });
  }

  return (
    <>
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} />
      <div
        role="region"
        aria-label={`${venueName} photos`}
        className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-zinc-200 sm:aspect-[2/1] lg:aspect-auto lg:h-[26rem]"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null || !many) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
        }}
      >
        {photos.map((src, i) => (
          <Image
            key={src + i}
            src={src}
            alt={i === 0 ? venueName : `${venueName}, photo ${i + 1}`}
            fill
            sizes="(max-width: 768px) 100vw, 900px"
            priority={i === 0}
            className={`object-cover transition-opacity duration-300 ${i === index ? "opacity-100" : "opacity-0"}`}
            aria-hidden={i !== index}
          />
        ))}

        {/* Share button on the right */}
        <button
          type="button"
          onClick={share}
          aria-label={`Share ${venueName}`}
          className="tactile absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-black shadow-sm cursor-pointer"
        >
          <Share className="h-5 w-5" />
        </button>

        {many && (
          <button
            type="button"
            onClick={() => setAllOpen(true)}
            className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-black tabular-nums shadow-sm cursor-pointer"
          >
            <Images className="h-3.5 w-3.5" />
            {index + 1} / {photos.length}
          </button>
        )}
      </div>

      {/* Small photos in a row under the big one */}
      {many && (
        <div className="mt-2 flex gap-2">
          {thumbs.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              className={`relative h-14 w-20 overflow-hidden rounded-xl bg-zinc-200 cursor-pointer sm:h-16 sm:w-24 ${
                i === index ? "ring-2 ring-brand ring-inset" : "opacity-80 hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill sizes="96px" className={`object-cover ${i === index ? "p-0.5 rounded-xl" : ""}`} />
            </button>
          ))}
          {overflow && (
            <button
              type="button"
              onClick={() => setAllOpen(true)}
              aria-label={`See all ${photos.length} photos`}
              className="flex h-14 w-20 items-center justify-center rounded-full border border-black/10 bg-white text-sm font-semibold text-black hover:bg-zinc-50 cursor-pointer sm:h-16 sm:w-24"
            >
              +{extra}
            </button>
          )}
        </div>
      )}

      {allOpen && <AllPhotos photos={photos} venueName={venueName} start={index} onClose={(i) => { setIndex(i); setAllOpen(false); }} />}
    </>
  );
}

/** Every photo full screen, swipe sideways; closing keeps the one you stopped on. */
function AllPhotos({
  photos,
  venueName,
  start,
  onClose,
}: {
  photos: string[];
  venueName: string;
  start: number;
  onClose: (index: number) => void;
}) {
  useHideBottomNav(true);
  const scroller = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(start);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = start * el.clientWidth;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose(Math.round((el?.scrollLeft ?? 0) / (el?.clientWidth || 1)));
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // Runs once when opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${venueName} photos`} className="fixed inset-0 z-[60] flex flex-col bg-black">
      <div className="flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white">
        <span className="text-sm font-semibold tabular-nums">
          {current + 1} / {photos.length}
        </span>
        <button
          type="button"
          onClick={() => onClose(current)}
          aria-label="Close photos"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div
        ref={scroller}
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / (e.currentTarget.clientWidth || 1)))}
        className="no-scrollbar flex flex-1 snap-x snap-mandatory overflow-x-auto"
      >
        {photos.map((src, i) => (
          <div key={src + i} className="relative h-full w-full shrink-0 snap-center">
            <Image src={src} alt={`${venueName}, photo ${i + 1}`} fill sizes="100vw" className="object-contain" />
          </div>
        ))}
      </div>
    </div>
  );
}
