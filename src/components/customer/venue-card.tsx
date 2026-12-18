import Link from "next/link";
import Image from "next/image";
import { MapPin, Star, ArrowUpRight, Zap, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TiltCard } from "@/components/customer/tilt-card";
import { SportTag } from "@/components/customer/sport-tag";
import { OfferTag, PriceTag } from "@/components/ui/price-tag";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import type { VenueSummary } from "@/types";

export function VenueCard({ venue }: { venue: VenueSummary }) {
  return (
    <TiltCard className="h-full">
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_4px_18px_-6px_rgba(9,9,11,0.08)] transition-all duration-300 hover:border-brand/60 hover:shadow-[0_18px_38px_-14px_rgba(255,85,0,0.22)]">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#09090B]">
          <Image
            src={venue.primary_image_url}
            alt={venue.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

          <div className="absolute left-3 top-3">
            <SportTag slug={venue.category_slug} label={venue.category_name} />
          </div>
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <OfferTag price={venue.starting_price} original={venue.original_price} />
            <SaveVenueButton venueId={venue.id} venueName={venue.name} />
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white">
            <span className="inline-flex items-center gap-1 font-medium">
              <MapPin className="h-3.5 w-3.5 text-brand shrink-0" strokeWidth={1.75} />
              <span>{venue.locality}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-0.5 font-semibold tabular-nums backdrop-blur-xs shrink-0">
              <Star className="h-3 w-3 fill-brand text-brand" />
              {venue.average_rating.toFixed(1)}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-zinc-600">
            {venue.booking_mode === "INSTANT" ? (
              <>
                <Zap className="h-3.5 w-3.5 fill-brand text-brand" strokeWidth={1.75} />
                Instant booking
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 text-zinc-500" strokeWidth={1.75} />
                Confirmed by the venue
              </>
            )}
          </p>

          <h3 className="text-base font-bold leading-snug tracking-tight text-black group-hover:underline transition-colors">
            {venue.name}
          </h3>

          {venue.distance_km !== null && venue.distance_km !== undefined && (
            <p className="mt-1 text-xs font-semibold text-black tabular-nums">
              {venue.distance_km} km away
            </p>
          )}

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">
            {venue.description}
          </p>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-black/5 pt-3 mt-4">
            <div>
              <p className="text-[11px] font-medium text-zinc-600">Starting from</p>
              <PriceTag
                price={venue.starting_price}
                original={venue.original_price}
                size="sm"
                unit={
                  venue.pricing_rules[0]?.pricing_model === "DAILY_PASS"
                    ? "day"
                    : venue.pricing_rules[0]?.pricing_model === "PER_GAME"
                    ? "game"
                    : venue.pricing_rules[0]?.pricing_model === "PER_PERSON"
                    ? "person"
                    : "hr"
                }
              />
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link href={`/venues/${venue.slug}`}>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs whitespace-nowrap"
                >
                  Details
                </Button>
              </Link>
              <Link href={`/venues/${venue.slug}#book`}>
                <Button
                  size="sm"
                  variant="accent"
                  className="text-xs font-bold whitespace-nowrap"
                >
                  Book
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </TiltCard>
  );
}
