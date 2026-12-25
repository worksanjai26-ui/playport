"use client";

import Image from "next/image";
import Link from "next/link";
import { MapPin, MoreHorizontal } from "lucide-react";
import { usePressHold } from "@/hooks/use-press-hold";
import { OfferTag } from "@/components/ui/price-tag";
import { formatINR } from "@/lib/utils";
import type { VenueSummary } from "@/types";

const UNIT: Record<string, string> = {
  HOURLY: "hr",
  COURT_HOURLY: "hr",
  DAILY_PASS: "day",
  WEEKLY_PASS: "week",
  MONTHLY_MEMBERSHIP: "month",
  PER_PERSON: "person",
  PER_SESSION: "session",
  PER_GAME: "game",
};

/** One saved arena. Tap opens it; press and hold (or •••) offers Remove. */
export function SavedVenueRow({
  venue,
  collapsing,
  onOptions,
}: {
  venue: VenueSummary;
  collapsing: boolean;
  onOptions: () => void;
}) {
  const { holding, bind } = usePressHold(onOptions);
  const unit = UNIT[venue.pricing_rules[0]?.pricing_model ?? "HOURLY"] ?? "hr";
  return (
    <div className="collapse-row" data-collapsed={collapsing}>
      <div className="group flex items-center gap-1">
        <Link
          href={`/venues/${venue.slug}`}
          {...bind}
          draggable={false}
          className={`press-hold flex min-w-0 flex-1 select-none [-webkit-touch-callout:none] items-center gap-3 rounded-2xl border border-black/10 bg-white p-2.5 transition-transform ${
            holding ? "scale-[0.98]" : ""
          }`}
        >
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
            <Image src={venue.primary_image_url} alt="" fill sizes="64px" className="object-cover" draggable={false} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-brand">{venue.category_name}</p>
            <p className="truncate text-[15px] font-bold text-black">{venue.name}</p>
            <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-zinc-600">
              <MapPin className="h-3 w-3 shrink-0 text-zinc-500" strokeWidth={2.25} />
              <span className="truncate">{venue.locality}</span>
              <span aria-hidden>·</span>
              <span className="shrink-0 font-semibold text-black tabular-nums">
                {formatINR(venue.starting_price)}
              </span>
              <span className="shrink-0">/ {unit}</span>
            </p>
          </div>
          <OfferTag price={venue.starting_price} original={venue.original_price} className="shrink-0 self-start" />
        </Link>
        <button
          type="button"
          onClick={onOptions}
          aria-label={`Options for ${venue.name}`}
          className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-700 hover:bg-zinc-100 md:flex cursor-pointer"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
