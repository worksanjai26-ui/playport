"use client";

import { useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { History } from "lucide-react";

export interface RecentVenue {
  id: string;
  slug: string;
  name: string;
  image: string;
  locality: string;
}

const KEY = "pp-recent-venues";
const EVENT = "pp-recent-venues-change";

function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Put on a venue page: records the visit (newest first, max 6). Renders nothing. */
export function TrackRecentlyViewed({ venue }: { venue: RecentVenue }) {
  useEffect(() => {
    try {
      const prev: RecentVenue[] = JSON.parse(readRaw());
      const next = [venue, ...prev.filter((v) => v.id !== venue.id)].slice(0, 6);
      localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
    } catch {
      // storage unavailable
    }
  }, [venue]);
  return null;
}

/** Arenas this device opened lately, newest first. */
export function useRecentVenues(): RecentVenue[] {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  try {
    return JSON.parse(raw) as RecentVenue[];
  } catch {
    return [];
  }
}

/** Small "Recently viewed" stack of venue chips. Hidden until there's history. */
export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const items = useRecentVenues().filter((v) => v.id !== excludeId);
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed" className="space-y-2">
      <h2 id="recently-viewed" className="flex items-center gap-1.5 text-sm font-semibold text-zinc-700">
        <History className="h-4 w-4" /> Recently viewed
      </h2>
      <ul className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
        {items.map((v) => (
          <li key={v.id} className="shrink-0">
            <Link
              href={`/venues/${v.slug}`}
              className="flex max-w-[220px] items-center gap-2 rounded-full border border-black/10 bg-white py-1 pr-3 pl-1 hover:border-black"
            >
              <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-zinc-200">
                <Image src={v.image} alt="" fill sizes="32px" className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold text-black">{v.name}</span>
                <span className="block truncate text-[11px] text-zinc-600">{v.locality}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
