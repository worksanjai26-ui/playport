"use client";

import { useState } from "react";
import { PriceTag } from "@/components/ui/price-tag";
import Image from "next/image";
import Link from "next/link";
import { Bookmark, Check, Copy, Tag, ArrowRight, Timer } from "lucide-react";
import { saveClaimedCode } from "@/lib/claimed-code";
import { OfferStamp, splitDiscount } from "@/components/ui/offer-stamp";
import { Button } from "@/components/ui/button";
import type { FeedItem } from "@/types";
import { endsLabel } from "@/lib/coupons";
import { feedHref, feedLabel } from "@/lib/feed-link";

interface OffersSectionProps {
  offers: FeedItem[];
  savedIds: Record<string, boolean>;
  onToggleSave: (id: string) => void;
}

export function OffersSection({
  offers,
  savedIds,
  onToggleSave,
}: OffersSectionProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  function copyCode(code: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  }

  return (
    <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto no-scrollbar px-4 pt-1 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
      {offers.map((offer) => {
        const isSaved = Boolean(savedIds[offer.id]);
        return (
          <div key={offer.id} className="relative w-[82%] shrink-0 snap-start pt-3 pl-3 sm:w-[46%] md:w-auto">
          {offer.discount_text && (
            <OfferStamp
              {...splitDiscount(offer.discount_text)}
              size={70}
              className="absolute top-0 left-0 z-10 -rotate-12"
            />
          )}
          <div
            className="group relative flex h-full flex-col overflow-hidden rounded-2xl border has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-black border-brand/30 bg-brand-tint transition-all hover:border-brand"
          >
            <div className="relative h-32 w-full bg-zinc-100">
              <Image
                src={offer.image_url}
                alt={offer.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <button
                type="button"
                onClick={() => onToggleSave(offer.id)}
                aria-label="Save offer"
                className="absolute top-3 right-3 z-[2] flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs hover:bg-brand transition-colors cursor-pointer"
              >
                <Bookmark
                  className={`h-4 w-4 ${isSaved ? "fill-white" : ""}`}
                />
              </button>
              <p className="absolute bottom-2.5 left-3 right-3 text-xs font-semibold text-zinc-200 truncate">
                {offer.venue_name ?? "PlayPort Arenas"}
              </p>
            </div>

            <div className="flex flex-1 flex-col p-4">
              <h3 className="text-base font-bold leading-snug text-black group-hover:underline">
                <Link href={feedHref(offer)} className={`after:absolute after:inset-0 after:z-[1] after:content-[""] focus-visible:outline-none`}>
                  {offer.title}
                </Link>
              </h3>
              {offer.offer_price != null && (
                <PriceTag
                  className="mt-2.5"
                  price={offer.offer_price}
                  original={offer.original_price}
                  unit={offer.price_unit}
                />
              )}

              <div className="relative z-[2] mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-black/25 bg-white px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-brand" />
                  <span className="font-mono-tech text-xs font-bold text-black">
                    {offer.promo_code ?? "PLAYPORT"}
                  </span>
                </div>
                {offer.promo_code && (
                  <button
                    type="button"
                    onClick={() => copyCode(offer.promo_code!)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-black hover:underline cursor-pointer"
                  >
                    {copiedCode === offer.promo_code ? (
                      <>
                        <Check className="h-3 w-3" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" /> Copy
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                <span
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700 ring-1 ring-red-200"
                  suppressHydrationWarning
                >
                  <Timer className="h-3.5 w-3.5 shrink-0" />
                  {offer.valid_until ? endsLabel(new Date(offer.valid_until)) : "Limited time"}
                </span>
                <Link
                  href={feedHref(offer)}
                  className="relative z-[2]"
                  // The code goes with them, so checkout fills it in.
                  onClick={() => offer.promo_code && saveClaimedCode(offer.promo_code)}
                >
                  <Button variant="accent" size="sm" className="group text-xs font-bold">
                    {feedLabel(offer)}
                    <ArrowRight className="arrow-go h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
          </div>
        );
      })}
    </div>
  );
}
