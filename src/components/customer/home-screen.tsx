"use client";

import { SectionHeader } from "@/components/ui/section-header";
import { PriceTag } from "@/components/ui/price-tag";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LocateFixed, MapPin, Search, Star } from "lucide-react";
import { AdCarousel } from "@/components/customer/ad-carousel";
import { OffersSection } from "@/components/customer/offers-section";
import { TimedOffers } from "@/components/customer/timed-offers";
import { LatestUpdatesFeed } from "@/components/customer/latest-updates-feed";
import { SportTag } from "@/components/customer/sport-tag";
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
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 pt-6 pb-10 sm:space-y-10 sm:px-6 lg:px-8">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={showToast} />
      {/* Greeting and search first, then a photo tile for each sport. */}
      <section className="space-y-4" aria-labelledby="home-heading">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#ff6a1a] via-brand to-[#d63f00] px-5 py-6 text-white shadow-[0_18px_40px_-16px_rgba(255,85,0,0.65)] sm:px-8 sm:py-9">
          <span aria-hidden className="absolute -right-10 -top-16 h-52 w-52 rounded-full border-[28px] border-white/10" />
          <span aria-hidden className="absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/10" />
          <div className="relative">
            {playerName && <p className="text-sm font-semibold">Hi {playerName.split(" ")[0]},</p>}
            <h1 id="home-heading" className="mt-1 max-w-md text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              What are you playing today?
            </h1>
            <p className="mt-2 text-sm font-medium">
              Turfs, courts, pools and more in Chennai.
            </p>
            <Link
              href="/search"
              className="keep-light-palette mt-4 flex h-12 max-w-md items-center gap-2.5 rounded-2xl bg-white px-4 text-sm font-semibold text-zinc-600 shadow-lg active:scale-[0.98] transition-transform"
            >
              <Search className="h-5 w-5 shrink-0 text-brand" /> <span className="truncate">Search arenas or sports</span>
            </Link>
          </div>
        </div>
        {categories.length > 0 && (
          <nav
            aria-label="Sports"
            className="-mx-4 flex gap-3 overflow-x-auto no-scrollbar px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-8 lg:px-0"
          >
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/explore?category=${cat.slug}`}
                className="group relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-brand shadow-md active:scale-95 transition-transform lg:h-32 lg:w-auto"
              >
                {cat.image_url && (
                  <Image src={cat.image_url} alt="" fill sizes="150px" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                )}
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#7a2400]/90 via-[#7a2400]/25 to-transparent" />
                <span className="absolute inset-x-2 bottom-2 text-xs font-bold leading-tight text-[#fff]">{cat.name}</span>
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
      <section id="offers" className="space-y-3 scroll-mt-20">
        <SectionHeader title="Flash deals" href="/explore?sort=price_asc" />
        <TimedOffers venues={popularVenues} />
      </section>

      {/* Offers */}
      {offers.length > 0 && (
        <section className="space-y-3">
          <SectionHeader title="Offers for you" href="/explore?sort=price_asc" />
          <OffersSection offers={offers} savedIds={savedIds} onToggleSave={toggleSave} />
        </section>
      )}

      {/* Book again (or popular, for new users) */}
      {(hasHistory ? bookAgainVenues : popularVenues).length > 0 && (
        <section className="space-y-3">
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
        <section className="space-y-3">
          <SectionHeader title="Venues near you" href="/explore?sort=nearest" />
          {!coords && (
            <button
              type="button"
              onClick={requestLocation}
              disabled={locating}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border-[1.5px] border-brand bg-white px-3.5 text-xs font-bold text-brand disabled:opacity-50 cursor-pointer"
            >
              <LocateFixed className="h-4 w-4" />
              {locating ? "Finding you…" : "Use my location"}
            </button>
          )}
          {coords && locationLabel && (
            <p className="flex items-center gap-1 text-xs text-zinc-600">
              <LocateFixed className="h-3.5 w-3.5 text-brand" /> Distances from {locationLabel}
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
        <section className="space-y-3">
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
    <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3.5 overflow-x-auto no-scrollbar px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8">
      {venues.map((venue) => (
        <Link
          key={venue.id}
          href={`/venues/${venue.slug}`}
          className="flex w-[76%] max-w-[290px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-lg transition-colors hover:border-brand/60 sm:w-[46%] md:w-[36%] lg:w-[270px]"
        >
          <div className="relative aspect-[16/10] bg-zinc-100">
            <Image
              src={venue.primary_image_url}
              alt={venue.name}
              fill
              sizes="240px"
              className="object-cover"
            />
            <SportTag
              slug={venue.category_slug}
              label={venue.category_name}
              className="absolute top-2 left-2"
            />
            <div className="absolute top-2 right-2 z-[2]">
              <SaveVenueButton venueId={venue.id} venueName={venue.name} />
            </div>
          </div>
          <div className="flex flex-1 flex-col p-3">
            {/* Full name (wraps, never cut off) with the area right under it; price sits at the bottom so cards line up. */}
            <p className="text-base font-semibold leading-snug text-black">{venue.name}</p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-zinc-500">
              <MapPin className="h-3 w-3 shrink-0 text-brand" strokeWidth={2.25} />
              {venue.locality}
              {typeof venue.distance_km === "number" && ` · ${venue.distance_km.toFixed(1)} km`}
            </p>
            <div className="mt-auto flex items-start justify-between gap-2 pt-2">
              <span className="inline-flex items-center gap-1 pt-0.5 text-xs font-bold text-black">
                <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                {venue.average_rating.toFixed(1)}
              </span>
              <PriceTag price={venue.starting_price} original={venue.original_price} unit="hr" size="sm" className="text-right [&>p]:justify-end" />
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
