"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { formatINR } from "@/lib/utils";
import { offerPercent } from "@/components/ui/price-tag";
import { getSelectedSlot, subscribeSelectedSlot } from "@/lib/selected-slot";

/**
 * Phones (< 768px): keeps the primary Book action pinned cleanly at the bottom
 * while the 5-tab bar steps aside. On tablets (md+), the BookingWidget sits
 * directly beside details so the bottom navigation remains accessible.
 */
export function VenueBookBar({
  venueId,
  startingPrice,
  originalPrice,
}: {
  venueId: string;
  startingPrice: number;
  originalPrice?: number | null;
}) {
  // The next open hour picked in the booking box; until it loads, the lowest price.
  const picked = useSyncExternalStore(subscribeSelectedSlot, getSelectedSlot, () => null);
  const slot = picked?.venueId === venueId ? picked : null;
  const pct = slot ? 0 : offerPercent(startingPrice, originalPrice);
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useHideBottomNav(isPhone);

  return (
    <div className="frosted fixed inset-x-0 bottom-0 z-40 border-t border-black/5 pb-safe lg:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-zinc-600 tabular-nums">
            {slot ? (
              <>
                <span className="max-[359px]:hidden">Total payable · </span>
                {slot.label}
              </>
            ) : (
              "From"
            )}
          </p>
          <p className="whitespace-nowrap text-lg font-bold text-black tabular-nums">
            {formatINR(slot ? slot.price : startingPrice)}
            <span className="text-xs font-medium text-zinc-600">{slot ? " total" : " /hr"}</span>
            {pct > 0 && (
              <>
                {" "}
                <del className="text-xs font-medium text-zinc-500">
                  {formatINR(originalPrice!)}
                </del>{" "}
                <span className="text-xs font-bold text-emerald-700">{pct}% off</span>
              </>
            )}
          </p>
        </div>
        <a
          href="#book"
          onClick={(e) => {
            e.preventDefault();
            document
              .getElementById("book")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-white hover:bg-brand-hover transition-colors"
        >
          Book slot
        </a>
      </div>
    </div>
  );
}
