"use client";

import { SectionHeader } from "@/components/ui/section-header";
import { priceUnit } from "@/components/customer/venue-card";
import { PriceTag } from "@/components/ui/price-tag";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import { useMemo, useState } from "react";
import { CardRow } from "@/components/ui/card-row";
import Image from "next/image";
import { LiveHeadline } from "@/components/customer/live-headline";
import Link from "next/link";
import { ChevronRight, LocateFixed, Star } from "lucide-react";
import { AdCarousel } from "@/components/customer/ad-carousel";
import { OffersSection } from "@/components/customer/offers-section";
import { TimedOffers } from "@/components/customer/timed-offers";
import { LatestUpdatesFeed } from "@/components/customer/latest-updates-feed";
import { HomeRewards } from "@/components/customer/home-rewards";
import { HomePicks } from "@/components/customer/home-picks";
import { SportPicker } from "@/components/customer/sport-picker";
import { formatINR } from "@/lib/utils";
import { RateLastGame, type RateableBooking } from "@/components/customer/rate-last-game";
import type { WalletSummary } from "@/lib/wallet";
import { useGeolocation } from "@/hooks/use-geolocation";
import { haversineDistanceKm } from "@/lib/location/chennai";
import type { Category, FeedItem, VenueSummary } from "@/types";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";
import { likedNews, savedNews } from "@/lib/kept-marks";
import { feedHref } from "@/lib/feed-link";

const CHENNAI_CENTRE = { lat: 13.0827, lng: 80.2707 };

interface HomeScreenProps {
  categories: Category[];
  items: FeedItem[];
  /** Venues from the user's past bookings, most recent first. */
  bookAgainVenues: VenueSummary[];
  /** Shown instead of "Book again" when the user has no bookings yet. */
  popularVenues: VenueSummary[];
  venues: VenueSummary[];
  wallet: WalletSummary;
  /** Games played so far this month. */
  gamesPlayed: number;
  /** Most recent completed game without a rating, if any. */
  rateBooking: RateableBooking | null;
  /** Used for the review's public name ("Rahul M"). */
  playerName: string;
  /** Changes through the day; worked out on the server so both sides agree. */
  headline: string;
}

/** Home: sports to pick, a row of arenas to try first, savings, arenas nearby, news. */
export function HomeScreen({
  categories,
  items,
  bookAgainVenues,
  popularVenues,
  venues,
  wallet,
  gamesPlayed,
  rateBooking,
  playerName,
  headline,
}: HomeScreenProps) {
  const likedIds = likedNews.use();
  const savedIds = savedNews.use();
  const [toast, setToast] = useState<string | null>(null);
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  const { coords, label: locationLabel, error: locationError, loading: locating, requestLocation } =
    useGeolocation();

  const ads = useMemo(() => items.filter((i) => i.kind === "SPONSORED_AD"), [items]);
  const offers = useMemo(() => items.filter((i) => i.kind === "OFFER"), [items]);
  const updates = useMemo(() => items.filter((i) => i.kind === "SPORTS_UPDATE"), [items]);

  // Until the user shares their location, sort by distance from central
  // Chennai (the launch city) but don't show distances, since they aren't theirs.
  const nearbyVenues = useMemo(() => {
    const origin = coords ?? CHENNAI_CENTRE;
    return venues
      .map((v) => ({
        venue: v,
        km: haversineDistanceKm(origin.lat, origin.lng, v.latitude, v.longitude),
      }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 8)
      .map(({ venue, km }) => ({ ...venue, distance_km: coords ? km : null }));
  }, [coords, venues]);

  const hasHistory = bookAgainVenues.length > 0;
  // One or two cards (292px each) leave room, so on laptops streak and coins take the rest of the row.
  const historyColumns =
    bookAgainVenues.length === 1
      ? "lg:grid-cols-[18.25rem_minmax(0,1fr)]"
      : bookAgainVenues.length === 2
        ? "lg:grid-cols-[37.25rem_minmax(0,1fr)]"
        : "lg:grid-cols-[minmax(0,1fr)_21rem]";

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  }

  function handleShare(item: FeedItem) {
    setShareItem({ title: "Share", text: item.title, path: feedHref(item) });
  }

  return (
    <div className="overflow-x-clip pb-10 sm:pb-16">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={showToast} />
      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 top-4 z-[60] mx-auto max-w-sm rounded-full bg-brand px-5 py-3 text-center text-sm font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      <div className="mx-auto w-full max-w-7xl space-y-10 px-4 pt-1 sm:space-y-12 sm:px-6 lg:pt-8">
        <div className="space-y-4">
          <h1 className="whitespace-pre-line text-[32px] font-bold leading-[1.1]! tracking-[-0.03em]! text-black sm:text-[40px]">
            <LiveHeadline initial={headline} />
          </h1>
          <AdCarousel ads={ads} />
        </div>

        <div className="space-y-6">
          <SportPicker categories={categories} venues={venues} />
          <HomePicks venues={venues} />
        </div>

        {rateBooking && <RateLastGame booking={rateBooking} authorName={playerName} />}

        {hasHistory ? (
          // Laptops: streak and coins sit beside the arenas, level with the cards (44px clears the heading).
          <div className={`space-y-10 sm:space-y-12 lg:grid lg:gap-3 lg:space-y-0 ${historyColumns}`}>
            <section className="min-w-0 space-y-3">
              <SectionHeader title="Play it again" href="/bookings" />
              <VenueRail label="Play it again" venues={bookAgainVenues} />
            </section>
            <div className="lg:pt-11">
              <HomeRewards wallet={wallet} games={gamesPlayed} stacked={bookAgainVenues.length > 1} />
            </div>
          </div>
        ) : (
          <HomeRewards wallet={wallet} games={gamesPlayed} />
        )}

        <section id="offers" className="scroll-mt-20 space-y-3">
          <SectionHeader title="Today only" href="/arenas/offers" />
          <TimedOffers venues={popularVenues} />
        </section>

        {offers.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title="Offers for you" href="/arenas/offers" />
            <OffersSection offers={offers} savedIds={savedIds} onToggleSave={savedNews.toggle} />
          </section>
        )}

        {nearbyVenues.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title="Close to you" href="/arenas/nearby" />
            <ul className="inset-list [--inset:92px] lg:grid lg:grid-cols-2">
              {nearbyVenues.slice(0, 6).map((v) => (
                <li key={v.id}>
                  <Link href={`/venues/${v.slug}`} className="flex items-center gap-3 py-2.5 pr-3 pl-4 active:bg-zinc-100">
                    <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-200">
                      <Image src={v.primary_image_url} alt="" fill sizes="64px" className="object-cover" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-base font-semibold leading-snug text-black">{v.name}</span>
                      <span className="mt-0.5 block truncate text-sm text-zinc-600">
                        {v.category_name} · {v.locality}
                        {typeof v.distance_km === "number" && ` · ${v.distance_km.toFixed(1)} km`}
                      </span>
                    </span>
                    <span className="shrink-0 text-[15px] tabular-nums text-zinc-600">{formatINR(v.starting_price)}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            {!coords && (
              <button
                type="button"
                onClick={requestLocation}
                disabled={locating}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-zinc-200/70 px-5 text-[15px] font-semibold text-black disabled:opacity-50"
              >
                <LocateFixed className="h-4 w-4" />
                {locating ? "Finding you…" : "Use my location"}
              </button>
            )}
            {coords && locationLabel && <p className="px-1 text-sm text-zinc-600">Distances from {locationLabel}.</p>}
            {locationError && (
              <p role="alert" className="text-sm font-medium text-red-700">
                {locationError}
              </p>
            )}
          </section>
        )}

        {updates.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title="What's new" href="/community?tab=posts" />
            <LatestUpdatesFeed
              updates={updates}
              likedIds={likedIds}
              savedIds={savedIds}
              onToggleLike={likedNews.toggle}
              onToggleSave={savedNews.toggle}
              onShare={handleShare}
            />
          </section>
        )}
      </div>
    </div>
  );
}

function VenueRail({ label, venues }: { label: string; venues: VenueSummary[] }) {
  return (
    <CardRow label={label} className="xl:mx-0 xl:scroll-px-0 xl:px-0">
      {venues.map((venue) => (
        <Link
          key={venue.id}
          href={`/venues/${venue.slug}`}
          className="peek-card flex shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-black/10 bg-white hover:border-black/25 sm:w-[46%] md:w-[36%] lg:w-[292px] lg:max-w-none"
        >
          <div className="relative aspect-[16/10] bg-zinc-200">
            <Image src={venue.primary_image_url} alt={venue.name} fill sizes="(max-width: 640px) 94vw, 292px" className="object-cover" />
            <div className="absolute top-2 right-2 z-[2]">
              <SaveVenueButton venueId={venue.id} venueName={venue.name} />
            </div>
          </div>
          <div className="flex flex-1 flex-col p-4">
            {/* Full name (wraps, never cut off), then sport and area; price sits at the bottom so cards line up. */}
            <div className="flex items-start justify-between gap-3">
              <p className="text-[15px] font-bold leading-snug text-black">{venue.name}</p>
              <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold leading-snug text-black tabular-nums">
                <Star className="h-3.5 w-3.5 fill-brand text-brand" aria-hidden />
                {venue.average_rating.toFixed(1)}
              </span>
            </div>
            <p className="mt-1 mb-3 truncate text-[13px] text-zinc-600">
              {venue.category_name} · {venue.locality}
              {typeof venue.distance_km === "number" && ` · ${venue.distance_km.toFixed(1)} km`}
            </p>
            <PriceTag price={venue.starting_price} original={venue.original_price} unit={priceUnit(venue)} size="sm" className="mt-auto" />
          </div>
        </Link>
      ))}
    </CardRow>
  );
}
