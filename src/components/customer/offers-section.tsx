"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bookmark, Check, Copy, Tag, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FeedItem } from "@/types";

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
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {offers.map((offer) => {
        const isSaved = Boolean(savedIds[offer.id]);
        return (
          <div
            key={offer.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xs transition-all hover:border-[#FF5500]/60"
          >
            <div className="relative h-36 w-full bg-[#09090B]">
              <Image
                src={offer.image_url}
                alt={offer.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute top-3 left-3 flex items-center gap-2">
                {offer.discount_text && (
                  <Badge variant="accent" className="text-[10px] font-extrabold uppercase">
                    {offer.discount_text}
                  </Badge>
                )}
              </div>
              <button
                type="button"
                onClick={() => onToggleSave(offer.id)}
                aria-label="Save offer"
                className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs hover:bg-[#FF5500] transition-colors cursor-pointer"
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
              <h3 className="text-base font-bold leading-snug text-[#09090B]">
                {offer.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                {offer.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-[#FF5500]" />
                  <span className="font-mono-tech text-xs font-bold text-[#09090B]">
                    {offer.promo_code ?? "PLAYPORT"}
                  </span>
                </div>
                {offer.promo_code && (
                  <button
                    type="button"
                    onClick={() => copyCode(offer.promo_code!)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF5500] hover:underline cursor-pointer"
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

              <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                <span className="text-[11px] font-medium text-zinc-500">
                  {offer.valid_until
                    ? `Valid till ${new Intl.DateTimeFormat("en-IN", {
                        day: "2-digit",
                        month: "short",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(offer.valid_until))}`
                    : "Limited time"}
                </span>
                <Link href={offer.cta_href}>
                  <Button variant="default" size="sm" className="text-xs font-bold">
                    {offer.cta_label}
                    <ArrowRight className="h-3.5 w-3.5" />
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
