"use client";

import Image from "next/image";
import Link from "next/link";
import { OfferStamp } from "@/components/ui/offer-stamp";
import { useSyncExternalStore } from "react";
import { Clock, Timer } from "lucide-react";
import { PriceTag } from "@/components/ui/price-tag";
import type { VenueSummary } from "@/types";
import { endsLabel } from "@/lib/coupons";

/**
 * Flash deals: a few venues discounted for a time window that closes at a set hour (IST),
 * each with a live countdown. Windows roll over to the next day once they close.
 */
const WINDOWS = [
  { label: "Morning slots", endsAtHour: 12, percent: 25, stampTop: "Early bird", stampBottom: "Off" },
  { label: "Evening rush", endsAtHour: 18, percent: 20, stampTop: "Rush hour", stampBottom: "Saver" },
  { label: "Late-night play", endsAtHour: 24, percent: 30, stampTop: "Night owl", stampBottom: "Off" },
];

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Next time the clock in India reads `hour`:00, as a UTC timestamp. */
function nextIstHour(now: number, hour: number) {
  const istNow = new Date(now + IST_OFFSET_MS);
  const target = Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate(), hour) - IST_OFFSET_MS;
  return target > now ? target : target + 24 * 60 * 60 * 1000;
}

// One shared one-second clock for every countdown on the page.
let clockNow = 0;
const listeners = new Set<() => void>();
let timer: number | undefined;
function subscribeClock(cb: () => void) {
  listeners.add(cb);
  if (timer === undefined) {
    clockNow = Date.now();
    timer = window.setInterval(() => {
      clockNow = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}
const getClock = () => clockNow || Date.now();
const getServerClock = () => 0;

function formatLeft(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

export function TimedOffers({ venues }: { venues: VenueSummary[] }) {
  // 0 on the server and first paint (no clock yet), so the markup matches before hydration.
  const now = useSyncExternalStore(subscribeClock, getClock, getServerClock);
  const deals = venues.slice(0, WINDOWS.length).map((venue, i) => {
    const w = WINDOWS[i];
    const price = Math.round((venue.starting_price * (100 - w.percent)) / 100 / 10) * 10;
    return { venue, ...w, price, original: venue.starting_price };
  });
  if (deals.length === 0) return null;

  // Soonest-ending first.
  const sorted = now
    ? [...deals].sort((a, b) => nextIstHour(now, a.endsAtHour) - nextIstHour(now, b.endsAtHour))
    : deals;

  return (
    <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto no-scrollbar px-4 pt-1 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
      {sorted.map((deal, slot) => {
        const left = now ? nextIstHour(now, deal.endsAtHour) - now : null;
        const urgent = left !== null && left < 60 * 60 * 1000;
        return (
          // Keyed by position: re-sorting after load must not move the card
          // the row is snapped to (that made the row jump to its end).
          <div key={slot} className="relative w-[88%] shrink-0 snap-start pt-3 pl-3 sm:w-[48%] md:w-auto">
          {/* Sticker sits on the card's corner, so it never covers the photo. */}
          <OfferStamp
            top={deal.stampTop}
            value={`${deal.percent}%`}
            bottom={deal.stampBottom}
            size={58}
            className="absolute top-0 left-0 z-10 -rotate-12"
          />
          <Link
            href={`/venues/${deal.venue.slug}`}
            className="flex h-full items-stretch gap-3 overflow-hidden rounded-2xl border border-black/10 bg-white p-2 transition-colors hover:border-brand/60"
          >
            <div className="relative w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
              <Image src={deal.venue.primary_image_url} alt={deal.venue.name} fill sizes="96px" className="object-cover" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col py-0.5">
              <p className="flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
                <Clock className="h-3 w-3 text-brand" strokeWidth={2} /> {deal.label}
              </p>
              <p className="mt-0.5 line-clamp-2 text-sm leading-snug font-bold text-black">{deal.venue.name}</p>
              <PriceTag price={deal.price} original={deal.original} unit="hr" size="sm" className="mt-1" />
              <p
                className={`mt-auto inline-flex items-center gap-1 pt-1.5 text-xs font-semibold tabular-nums ${
                  urgent ? "text-red-700" : "text-black"
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                {left === null
                  ? "Ends today"
                  : urgent
                    ? `Ends in ${formatLeft(left)}`
                    : // Midnight reads as 11:59 PM tonight, not 12:00 AM tomorrow.
                      endsLabel(
                        new Date(nextIstHour(now, deal.endsAtHour) - (deal.endsAtHour === 24 ? 60_000 : 0)),
                        new Date(now),
                      )}
              </p>
            </div>
          </Link>
          </div>
        );
      })}
    </div>
  );
}
