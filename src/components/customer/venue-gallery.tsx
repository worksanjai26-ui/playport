"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Images, Share, X } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";

/** How many small photos fit in the left column before the rest fold into a "+N" tile. */
const SHOWN_THUMBS = 3;

/**
 * Arena photos: one big photo, a column of small photos down the left to pick
 * from (the last one says "+N" when there are more), and a round Share button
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
        className="mask-reveal relative h-72 overflow-hidden rounded-3xl bg-zinc-200 [--mask-r:24px] sm:h-[26rem]"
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

        {/* Small photos down the left */}
        {many && (
          <div className="absolute top-3 left-3 flex flex-col gap-2">
            {thumbs.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={`relative h-14 w-14 overflow-hidden rounded-2xl bg-white shadow-md transition-[box-shadow,transform] cursor-pointer sm:h-16 sm:w-16 ${
                  i === index ? "ring-2 ring-white ring-offset-0 scale-105" : "opacity-90 hover:opacity-100"
                }`}
              >
                <Image src={src} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
            {overflow && (
              <button
                type="button"
                onClick={() => setAllOpen(true)}
                aria-label={`See all ${photos.length} photos`}
                className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-base font-semibold text-zinc-700 shadow-md cursor-pointer sm:h-16 sm:w-16 ${
                  index >= SHOWN_THUMBS ? "ring-2 ring-brand" : ""
                }`}
              >
                +{extra}
              </button>
            )}
          </div>
        )}

        {/* Round Share button on the right */}
        <button
          type="button"
          onClick={share}
          aria-label={`Share ${venueName}`}
          className="tactile absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow-md cursor-pointer"
        >
          <Share className="h-5 w-5" />
        </button>

        {many && (
          <button
            type="button"
            onClick={() => setAllOpen(true)}
            className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-black tabular-nums shadow-md cursor-pointer"
          >
            <Images className="h-3.5 w-3.5" />
            {index + 1} / {photos.length}
          </button>
        )}
      </div>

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
