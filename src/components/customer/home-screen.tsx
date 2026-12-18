"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Film, MessageCircle, Sparkles } from "lucide-react";
import { AdvertisementCard } from "@/components/customer/advertisement-card";
import { OffersSection } from "@/components/customer/offers-section";
import { LatestUpdatesFeed } from "@/components/customer/latest-updates-feed";
import { Badge } from "@/components/ui/badge";
import type { FeedItem } from "@/types";

export function HomeFeedHub({ items }: { items: FeedItem[] }) {
  const [activeTab, setActiveTab] = useState<
    "ALL" | "SPONSORED_AD" | "OFFER" | "SPORTS_UPDATE"
  >("ALL");
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [shareToast, setShareToast] = useState<string | null>(null);

  const ads = useMemo(
    () => items.filter((item) => item.kind === "SPONSORED_AD"),
    [items]
  );
  const offers = useMemo(
    () => items.filter((item) => item.kind === "OFFER"),
    [items]
  );
  const updates = useMemo(
    () => items.filter((item) => item.kind === "SPORTS_UPDATE"),
    [items]
  );

  function toggleLike(id: string) {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleSave(id: string) {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  async function handleShare(item: FeedItem) {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${item.cta_href}`
        : item.cta_href;

    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: item.title,
          text: item.description,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setShareToast(`Link copied for "${item.title}"`);
    setTimeout(() => setShareToast(null), 2400);
  }

  const showAds = activeTab === "ALL" || activeTab === "SPONSORED_AD";
  const showOffers = activeTab === "ALL" || activeTab === "OFFER";
  const showUpdates = activeTab === "ALL" || activeTab === "SPORTS_UPDATE";

  return (
    <section className="mx-auto max-w-7xl px-4 pt-10 pb-4 sm:px-6 space-y-10">
      {/* Mobile Quick App Jump Bar */}
      <div className="grid grid-cols-3 gap-2.5 sm:hidden">
        <Link
          href="/explore"
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-3 text-center shadow-2xs active:scale-95 transition-transform"
        >
          <Compass className="h-5 w-5 text-[#FF5500]" />
          <span className="text-[11px] font-bold text-[#09090B]">Find Arenas</span>
        </Link>
        <Link
          href="/community?view=reels"
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-3 text-center shadow-2xs active:scale-95 transition-transform"
        >
          <Film className="h-5 w-5 text-[#FF5500]" />
          <span className="text-[11px] font-bold text-[#09090B]">Sports Reels</span>
        </Link>
        <Link
          href="/messages"
          className="flex flex-col items-center gap-1.5 rounded-2xl border border-zinc-200 bg-white p-3 text-center shadow-2xs active:scale-95 transition-transform"
        >
          <MessageCircle className="h-5 w-5 text-[#FF5500]" />
          <span className="text-[11px] font-bold text-[#09090B]">Arena Chat</span>
        </Link>
      </div>

      {/* Feed Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="accent" className="mb-2">
            <Sparkles className="mr-1 h-3 w-3" /> Live PlayPort Pulse
          </Badge>
          <h2 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B] sm:text-4xl">
            Tournaments, Offers &amp; Updates
          </h2>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { key: "ALL" as const, label: "All Feed" },
            { key: "SPONSORED_AD" as const, label: "Sponsored" },
            { key: "OFFER" as const, label: "Deals & Passes" },
            { key: "SPORTS_UPDATE" as const, label: "Sports Updates" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === tab.key
                  ? "bg-[#09090B] text-white"
                  : "bg-white border border-zinc-200 text-zinc-700 hover:border-[#FF5500]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {shareToast && (
        <div className="rounded-xl border border-[#FF5500]/30 bg-orange-50 px-4 py-2.5 text-xs font-semibold text-[#09090B]">
          {shareToast}
        </div>
      )}

      {/* A. Sponsored Advertisements & Tournament Promos */}
      {showAds && ads.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-[#09090B]">
              Featured Tournaments &amp; Partner Spotlights
            </h3>
            <Link
              href="/explore"
              className="text-xs font-bold text-[#FF5500] hover:underline inline-flex items-center gap-1"
            >
              See all arenas <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {ads.map((ad) => (
              <AdvertisementCard
                key={ad.id}
                item={ad}
                liked={Boolean(likedIds[ad.id])}
                saved={Boolean(savedIds[ad.id])}
                onToggleLike={toggleLike}
                onToggleSave={toggleSave}
                onShare={handleShare}
              />
            ))}
          </div>
        </div>
      )}

      {/* B. Offers & Promotions */}
      {showOffers && offers.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-[#09090B]">
              Active Arena Offers &amp; Memberships
            </h3>
            <Link
              href="/explore?sort=price_asc"
              className="text-xs font-bold text-[#FF5500] hover:underline inline-flex items-center gap-1"
            >
              Lowest prices <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <OffersSection
            offers={offers}
            savedIds={savedIds}
            onToggleSave={toggleSave}
          />
        </div>
      )}

      {/* C. Latest Updates Vertical Feed */}
      {showUpdates && updates.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-extrabold uppercase tracking-wide text-[#09090B]">
              Latest Chennai &amp; Platform Updates
            </h3>
            <Link
              href="/community"
              className="text-xs font-bold text-[#FF5500] hover:underline inline-flex items-center gap-1"
            >
              Open Community <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <LatestUpdatesFeed
            updates={updates}
            likedIds={likedIds}
            savedIds={savedIds}
            onToggleLike={toggleLike}
            onToggleSave={toggleSave}
            onShare={handleShare}
          />
        </div>
      )}
    </section>
  );
}
