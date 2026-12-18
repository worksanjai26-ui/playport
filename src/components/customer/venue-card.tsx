import Link from "next/link";
import Image from "next/image";
import { MapPin, Star, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TiltCard } from "@/components/customer/tilt-card";
import { formatINR } from "@/lib/utils";
import type { VenueSummary } from "@/types";

export function VenueCard({ venue }: { venue: VenueSummary }) {
  return (
    <TiltCard className="h-full">
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_4px_18px_-6px_rgba(9,9,11,0.08)] transition-all duration-300 hover:border-[#FF5500]/60 hover:shadow-[0_18px_38px_-14px_rgba(255,85,0,0.22)]">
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
            <Badge className="bg-white/95 text-[#09090B] border-0 shadow-xs font-semibold">
              {venue.category_name}
            </Badge>
          </div>

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white">
            <span className="inline-flex items-center gap-1 font-medium">
              <MapPin className="h-3.5 w-3.5 text-[#FF5500] shrink-0" strokeWidth={1.75} />
              <span>{venue.locality}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-black/75 px-2 py-0.5 font-semibold tabular-nums backdrop-blur-xs shrink-0">
              <Star className="h-3 w-3 fill-[#FF5500] text-[#FF5500]" />
              {venue.average_rating.toFixed(1)}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-full px-2 py-0.5">
              {venue.booking_mode === "INSTANT" ? "Instant Booking" : "Owner Approval"}
            </span>
            {venue.is_sample && (
              <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/70 rounded-full px-2 py-0.5">
                Sample Listing
              </span>
            )}
          </div>

          <h3 className="text-base font-bold leading-snug tracking-tight text-[#09090B] group-hover:text-[#FF5500] transition-colors">
            {venue.name}
          </h3>

          {venue.distance_km !== null && venue.distance_km !== undefined && (
            <p className="mt-1 text-xs font-semibold text-[#FF5500] tabular-nums">
              {venue.distance_km} km away
            </p>
          )}

          <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
            {venue.description}
          </p>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 mt-4">
            <div>
              <p className="text-[11px] font-medium text-zinc-400">Starting from</p>
              <p className="text-base font-bold tabular-nums text-[#09090B] whitespace-nowrap">
                {formatINR(venue.starting_price)}
                <span className="text-xs font-medium text-zinc-500">
                  {" "}
                  / {venue.pricing_rules[0]?.pricing_model === "DAILY_PASS"
                    ? "day"
                    : venue.pricing_rules[0]?.pricing_model === "PER_GAME"
                    ? "game"
                    : venue.pricing_rules[0]?.pricing_model === "PER_PERSON"
                    ? "person"
                    : "hr"}
                </span>
              </p>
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
