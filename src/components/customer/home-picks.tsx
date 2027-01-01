import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import { priceUnit } from "@/components/customer/venue-card";
import { PriceTag } from "@/components/ui/price-tag";
import { SectionHeader } from "@/components/ui/section-header";
import { homePicks } from "@/lib/home-picks";
import type { VenueSummary } from "@/types";

/** A row of arenas worth trying first, each with its price and a way straight to its slots. */
export function HomePicks({ venues }: { venues: VenueSummary[] }) {
  const picks = homePicks(venues);
  if (picks.length === 0) return null;

  return (
    <section className="space-y-3">
      <SectionHeader title="Where Chennai plays" href="/arenas/all" />
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 xl:mx-0 xl:scroll-px-0 xl:px-0">
        {picks.map((venue, i) => (
          <li
            key={venue.id}
            className="peek-card relative flex shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-black/10 bg-white hover:border-black/25 sm:w-[46%] md:w-[36%] lg:w-[320px]"
          >
            <Link href={`/venues/${venue.slug}`} className="block flex-1">
              <span className="relative block aspect-[16/10] bg-zinc-200">
                <Image src={venue.primary_image_url} alt="" fill priority={i === 0} sizes="(max-width: 640px) 94vw, 320px" className="object-cover" />
              </span>
              <span className="block px-4 pt-4">
                <span className="flex items-start justify-between gap-3">
                  <span className="text-[15px] font-bold leading-snug text-black">{venue.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold leading-snug text-black tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-brand text-brand" aria-hidden />
                    {venue.average_rating.toFixed(1)}
                  </span>
                </span>
                <span className="mt-1 block truncate text-[13px] text-zinc-600">
                  {venue.category_name} · {venue.locality}
                </span>
              </span>
            </Link>
            <div className="absolute top-2 right-2 z-[2]">
              <SaveVenueButton venueId={venue.id} venueName={venue.name} />
            </div>
            <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-4">
              <PriceTag price={venue.starting_price} original={venue.original_price} unit={priceUnit(venue)} size="sm" className="min-w-0" />
              <Link
                href={`/venues/${venue.slug}#book`}
                aria-label={`View slots at ${venue.name}`}
                className="flex h-11 shrink-0 items-center rounded-full bg-brand px-5 text-[15px] font-bold text-white"
              >
                View slots
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
