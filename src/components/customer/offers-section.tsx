"use client";

import { useState } from "react";
import { PriceTag } from "@/components/ui/price-tag";
import Image from "next/image";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { SaveIcon } from "@/components/ui/toggle-icon";
import { saveClaimedCode } from "@/lib/claimed-code";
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
    <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
      {offers.map((offer) => {
        const isSaved = Boolean(savedIds[offer.id]);
        return (
          <div
            key={offer.id}
            className="group relative peek-card flex shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-black/10 bg-white transition-colors hover:border-black/25 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-brand sm:w-[46%] md:w-auto"
          >
            <div className="relative h-36 w-full bg-zinc-200">
              <Image
                src={offer.image_url}
                alt={offer.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
              {offer.discount_text && (
                <span className="keep-light-palette absolute bottom-3 left-3 rounded-md bg-white px-2 py-1 text-xs font-bold text-black">
                  {offer.discount_text}
                </span>
              )}
              <button
                type="button"
                onClick={() => onToggleSave(offer.id)}
                aria-label="Save offer"
                className="keep-light-palette absolute top-2 right-2 z-[2] flex h-11 w-11 items-center justify-center active:scale-100 cursor-pointer"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-sm">
                  <SaveIcon active={isSaved} />
                </span>
              </button>
            </div>

            <div className="flex flex-1 flex-col p-4">
              <p className="truncate text-[13px] text-zinc-600">{offer.venue_name ?? "PlayPort arenas"}</p>
              <h3 className="mt-0.5 text-[15px] font-bold leading-snug text-black">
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

              <div className="relative z-[2] mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-zinc-100 px-3">
                <div className="flex min-h-11 items-center gap-1.5">
                  <span className="text-[13px] text-zinc-600">Code</span>
                  <span className="text-[13px] font-bold text-black">
                    {offer.promo_code ?? "PLAYPORT"}
                  </span>
                </div>
                {offer.promo_code && (
                  <button
                    type="button"
                    onClick={() => copyCode(offer.promo_code!)}
                    className="inline-flex items-center gap-1 min-h-11 text-[13px] font-semibold text-black hover:underline cursor-pointer"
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
                  className="shrink-0 whitespace-nowrap text-[13px] text-zinc-600"
                  suppressHydrationWarning
                >
                  {offer.valid_until ? endsLabel(new Date(offer.valid_until)) : "Limited time"}
                </span>
                <Link
                  href={feedHref(offer)}
                  className="relative z-[2]"
                  // The code goes with them, so checkout fills it in.
                  onClick={() => offer.promo_code && saveClaimedCode(offer.promo_code)}
                >
                  <Button variant="accent" size="sm" className="h-11 lg:h-9">
                    {feedLabel(offer)}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
