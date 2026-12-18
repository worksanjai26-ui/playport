"use client";

import { Zap } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { formatINR } from "@/lib/utils";
import { offerPercent } from "@/components/ui/price-tag";

/**
 * Phones: the main action (Book) always sits in the same place, a bar at the
 * bottom of the screen. The tab bar steps aside on venue pages, like app detail screens.
 */
export function VenueBookBar({ startingPrice, originalPrice }: { startingPrice: number; originalPrice?: number | null }) {
  const pct = offerPercent(startingPrice, originalPrice);
  useHideBottomNav(true);
  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-zinc-600">From</p>
          <p className="text-lg font-bold text-black tabular-nums">
            {formatINR(startingPrice)}
            <span className="text-xs font-medium text-zinc-600"> /hr</span>
            {pct > 0 && (
              <>
                {" "}
                <del className="text-xs font-medium text-zinc-500">{formatINR(originalPrice!)}</del>{" "}
                <span className="text-xs font-semibold text-emerald-700">{pct}% off</span>
              </>
            )}
          </p>
        </div>
        <a
          href="#book"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("book")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand px-6 text-base font-bold text-white hover:bg-brand-hover"
        >
          <Zap className="h-4 w-4" /> Book slot
        </a>
      </div>
    </div>
  );
}
