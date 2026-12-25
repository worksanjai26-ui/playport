"use client";

import { SectionHeader } from "@/components/ui/section-header";
import { PriceTag } from "@/components/ui/price-tag";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LocateFixed, Search, Star } from "lucide-react";
import { AdCarousel } from "@/components/customer/ad-carousel";
import { OffersSection } from "@/components/customer/offers-section";
import { TimedOffers } from "@/components/customer/timed-offers";
import { LatestUpdatesFeed } from "@/components/customer/latest-updates-feed";
import { WalletCard } from "@/components/customer/wallet-card";
import { RateLastGame, type RateableBooking } from "@/components/customer/rate-last-game";
import type { WalletSummary } from "@/lib/wallet";
import { useGeolocation } from "@/hooks/use-geolocation";
import { haversineDistanceKm } from "@/lib/location/chennai";
import type { Category, FeedItem, VenueSummary } from "@/types";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";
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
  /** Most recent completed game without a rating, if any. */
  rateBooking: RateableBooking | null;
  /** Used for the review's public name ("Rahul M"). */
  playerName: string;
}

/**
 * App-style Home tab (UI/UX doc section 8; PRD H-1 to H-4):
 * ad carousel, heading + sport chips, flash deals, offers, book again,
 * venues near you, latest updates.
 */
export function HomeScreen({
  categories,
  items,
  bookAgainVenues,
  popularVenues,
  venues,
  wallet,
  rateBooking,
  playerName,
}: HomeScreenProps) {
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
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

  function toggleLike(id: string) {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function toggleSave(id: string) {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  }

  function handleShare(item: FeedItem) {
    setShareItem({ title: "Share", text: item.title, path: feedHref(item) });
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 pt-6 pb-12 sm:space-y-12 sm:px-6 sm:pt-8">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={showToast} />
      {/* Greeting and search first, then a photo tile for each sport. */}
      <section className="space-y-6" aria-labelledby="home-heading">
        <div>
          {playerName && <p className="text-sm text-zinc-600">Hi {playerName.split(" ")[0]}</p>}
          <h1 id="home-heading" className="text-2xl font-extrabold tracking-tight text-black sm:text-3xl">
            What are you playing today?
          </h1>
          {/* Tablets and laptops search from the header, so this one is for phones. */}
          <Link
            href="/search"
            className="mt-4 flex h-12 items-center gap-2.5 rounded-lg border border-black/15 bg-white px-3.5 text-sm text-zinc-600 md:hidden"
          >
            <Search className="h-5 w-5 shrink-0 text-zinc-500" /> <span className="truncate">Search arenas, sports or areas</span>
          </Link>
        </div>
        {categories.length > 0 && (
          <nav
            aria-label="Sports"
            className="-mx-4 flex gap-3 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:gap-4 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:px-0"
          >
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/explore?category=${cat.slug}`}
                className="group w-20 shrink-0 rounded-lg sm:w-28 lg:w-auto"
              >
                <span className="relative block aspect-square overflow-hidden rounded-lg bg-zinc-200 lg:aspect-[4/3]">
                  {cat.image_url && <Image src={cat.image_url} alt="" fill sizes="150px" className="object-cover" />}
                </span>
                <span className="mt-2 block text-xs font-semibold leading-tight text-black group-hover:underline sm:text-sm">
                  {cat.name}
                </span>
              </Link>
            ))}
          </nav>
        )}
      </section>

      <AdCarousel ads={ads} />

      {rateBooking && <RateLastGame booking={rateBooking} authorName={playerName} />}

      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 top-4 z-[60] mx-auto max-w-sm rounded-xl bg-brand px-4 py-3 text-center text-sm font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Flash deals: live countdowns */}
      <section id="offers" className="space-y-4 scroll-mt-20">
        <SectionHeader title="Flash deals" href="/explore?sort=price_asc" />
        <TimedOffers venues={popularVenues} />
      </section>

      {/* Offers */}
      {offers.length > 0 && (
        <section className="space-y-4">
          <SectionHeader title="Offers for you" href="/explore?sort=price_asc" />
          <OffersSection offers={offers} savedIds={savedIds} onToggleSave={toggleSave} />
        </section>
      )}

      {/* Book again (or popular, for new users) */}
      {(hasHistory ? bookAgainVenues : popularVenues).length > 0 && (
        <section className="space-y-4">
          <SectionHeader
            title={hasHistory ? "Book again" : "Popular right now"}
            href={hasHistory ? "/bookings" : "/explore?sort=popular"}
          />
          <VenueRail venues={hasHistory ? bookAgainVenues : popularVenues} />
        </section>
      )}

      <WalletCard wallet={wallet} />

      {/* Venues near you */}
      {nearbyVenues.length > 0 && (
        <section className="space-y-4">
          <SectionHeader title="Venues near you" href="/explore?sort=nearest" />
          {!coords && (
            <button
              type="button"
              onClick={requestLocation}
              disabled={locating}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-black/15 bg-white px-3.5 text-sm font-semibold text-black hover:bg-zinc-50 disabled:opacity-50 cursor-pointer"
            >
              <LocateFixed className="h-4 w-4" />
              {locating ? "Finding you…" : "Use my location"}
            </button>
          )}
          {coords && locationLabel && (
            <p className="flex items-center gap-1 text-xs text-zinc-600">
              <LocateFixed className="h-3.5 w-3.5 text-zinc-500" /> Distances from {locationLabel}
            </p>
          )}
          {locationError && (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-xs font-medium text-red-700">
              <span>{locationError}</span>
              <button type="button" onClick={requestLocation} className="font-bold text-brand underline underline-offset-2 cursor-pointer">
                Try again
              </button>
              <Link href="/explore" className="font-bold text-brand underline underline-offset-2">
                Pick an area instead
              </Link>
            </div>
          )}
          <VenueRail venues={nearbyVenues} />
        </section>
      )}

      {/* Latest updates */}
      {updates.length > 0 && (
        <section className="space-y-4">
          <SectionHeader title="Latest updates" href="/community" />
          <LatestUpdatesFeed
            updates={updates}
            likedIds={likedIds}
            savedIds={savedIds}
            onToggleLike={toggleLike}
            onToggleSave={toggleSave}
            onShare={handleShare}
          />
        </section>
      )}
    </div>
  );
}

function VenueRail({ venues }: { venues: VenueSummary[] }) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 xl:mx-0 xl:scroll-px-0 xl:px-0">
      {venues.map((venue) => (
        <Link
          key={venue.id}
          href={`/venues/${venue.slug}`}
          className="flex w-[76%] max-w-[290px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-black/10 bg-white hover:border-black/25 sm:w-[46%] md:w-[36%] lg:w-[292px] lg:max-w-none"
        >
          <div className="relative aspect-[16/10] bg-zinc-200">
            <Image src={venue.primary_image_url} alt={venue.name} fill sizes="292px" className="object-cover" />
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
            <PriceTag price={venue.starting_price} original={venue.original_price} unit="hr" size="sm" className="mt-auto" />
          </div>
        </Link>
      ))}
    </div>
  );
}
