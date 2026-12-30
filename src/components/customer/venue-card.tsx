import Link from "next/link";
import Image from "next/image";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PriceTag } from "@/components/ui/price-tag";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import type { VenueSummary } from "@/types";

const UNIT: Partial<Record<VenueSummary["pricing_rules"][number]["pricing_model"], string>> = {
  DAILY_PASS: "day",
  PER_GAME: "game",
  PER_PERSON: "person",
};

/** What an arena's price is for: an hour, a day, a game or a person. */
export function priceUnit(venue: VenueSummary): string {
  const model = venue.pricing_rules[0]?.pricing_model;
  return (model && UNIT[model]) ?? "hr";
}

/** An arena in a list. The whole card opens the arena; Book jumps straight to its slots. */
export function VenueCard({ venue }: { venue: VenueSummary }) {
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition-colors hover:border-black/25 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand">
      <div className="relative aspect-[16/10] w-full bg-zinc-200">
        <Image
          src={venue.primary_image_url}
          alt={venue.name}
          fill
          sizes="(max-width: 640px) 94vw, 320px"
          className="object-cover"
        />
        <div className="absolute right-2 top-2 z-[2]">
          <SaveVenueButton venueId={venue.id} venueName={venue.name} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[15px] font-bold leading-snug text-black">
            <Link
              href={`/venues/${venue.slug}`}
              className="after:absolute after:inset-0 after:z-[1] after:content-[''] focus-visible:outline-none"
            >
              {venue.name}
            </Link>
          </h3>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold leading-snug text-black tabular-nums">
            <Star className="h-3.5 w-3.5 fill-brand text-brand" aria-hidden />
            {venue.average_rating.toFixed(1)}
          </span>
        </div>
        <p className="mt-1 truncate text-[13px] text-zinc-600">
          {venue.category_name} · {venue.locality}
          {venue.distance_km !== null && venue.distance_km !== undefined && ` · ${venue.distance_km} km`}
        </p>
        <p className="mt-0.5 mb-4 text-[13px] text-zinc-600">
          {venue.booking_mode === "INSTANT" ? "Instant confirmation" : "Confirmed by the venue"}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-black/10 pt-3">
          <PriceTag
            price={venue.starting_price}
            original={venue.original_price}
            size="sm"
            unit={priceUnit(venue)}
          />
          <Link href={`/venues/${venue.slug}#book`} aria-label={`Book ${venue.name}`} className="relative z-[2] shrink-0">
            <Button size="sm" variant="accent" className="h-11 px-5 lg:h-9 lg:px-4" tabIndex={-1}>
              Book
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
