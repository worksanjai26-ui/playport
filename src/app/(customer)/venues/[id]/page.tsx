import { HashLanding } from "@/components/common/hash-landing";
import { notFound } from "next/navigation";
import {
  MapPin,
  Star,
  Phone,
  Mail,
  Check,
} from "lucide-react";
import { BookingWidget } from "@/components/customer/booking-widget";
import { TrackRecentlyViewed } from "@/components/customer/recently-viewed";
import { VenueBookBar } from "@/components/customer/venue-book-bar";
import { ExpandableText } from "@/components/ui/expandable-text";
import { VenueGallery } from "@/components/customer/venue-gallery";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import { LikeVenueButton } from "@/components/customer/like-venue-button";
import { MapView } from "@/components/common/map-view";
import { getVenueByIdOrSlug } from "@/services/venue.service";
import { getCustomerBookings } from "@/services/booking.service";
import { GameCard } from "@/components/customer/game-card";
import { getGames } from "@/services/game.service";
import { getViewer } from "@/services/viewer.service";
import { DEMO_BOOKINGS } from "@/lib/demo/demo-data";
import { getReferralBonuses } from "@/services/referral.service";
import { countBookings } from "@/lib/fees";
import { buildWallet } from "@/lib/wallet";
import { formatINR } from "@/lib/utils";
import type { PricingModel } from "@/types";


const PRICE_UNIT: Record<PricingModel, string> = {
  HOURLY: "hr",
  COURT_HOURLY: "hr",
  DAILY_PASS: "day",
  WEEKLY_PASS: "week",
  MONTHLY_MEMBERSHIP: "month",
  PER_PERSON: "person",
  PER_SESSION: "session",
  PER_GAME: "game",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { venue } = await getVenueByIdOrSlug(id);
  if (!venue) return { title: "Arena not found" };
  return {
    title: `${venue.name}, ${venue.locality}`,
    description: venue.description?.slice(0, 160),
  };
}

export default async function VenueDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ venue }, viewer] = await Promise.all([getVenueByIdOrSlug(id), getViewer()]);

  if (!venue) {
    notFound();
  }

  // Games other players have posted here.
  const games = (await getGames(viewer.realUserId, venue.id)).filter((g) => g.status === "OPEN");

  // Coins the player can put towards this booking (the server checks again when booking).
  const [myBookings, bonuses] = await Promise.all([
    viewer.realUserId ? getCustomerBookings(viewer.realUserId) : viewer.demo ? DEMO_BOOKINGS : [],
    getReferralBonuses(viewer.realUserId),
  ]);
  const coinBalance = buildWallet(myBookings, new Date(), bonuses).balance;

  const gallery = Array.from(new Set([venue.primary_image_url, ...venue.images].filter(Boolean)));

  const courts = venue.resources.map((res) => ({
    key: res.id,
    name: res.name,
    detail: res.description ?? `${res.slot_duration_minutes}-minute slots`,
    value: `Up to ${res.capacity} players`,
  }));
  const prices = venue.pricing_rules.map((r) => {
    const unit = PRICE_UNIT[r.pricing_model];
    const extras = [
      r.peak_hour_price ? `Peak ${formatINR(r.peak_hour_price)}` : null,
      r.weekend_price ? `Weekend ${formatINR(r.weekend_price)}` : null,
    ].filter(Boolean);
    return {
      key: r.id,
      name: r.name,
      detail: extras.length > 0 ? extras.join(" · ") : "Same price all week",
      value: `${formatINR(r.base_price)}${unit ? ` / ${unit}` : ""}`,
    };
  });

  return (
    <div className="beside-back mx-auto max-w-7xl px-4 pt-2 pb-28 sm:px-6 lg:pt-6 lg:pb-4">
      <VenueBookBar venueId={venue.id} startingPrice={venue.starting_price} originalPrice={venue.original_price} />
      <TrackRecentlyViewed
        venue={{
          id: venue.id,
          slug: venue.slug,
          name: venue.name,
          image: venue.primary_image_url,
          locality: venue.locality,
        }}
      />
      {/* Laptops: everything reads down the left while the booking box stays put on the right.
          Phones: details, booking, then ratings, location and contact. */}
      <div className="grid gap-10 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <div className="min-w-0 space-y-10 lg:col-span-7 xl:col-span-8">
          <div>
            {/* Header: sport and booking type, the arena's full name, then where it is. */}
            <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-zinc-600">
              <span>{venue.category_name}</span>
              <span aria-hidden>·</span>
              {venue.booking_mode === "INSTANT" ? (
                <span>Instant booking</span>
              ) : (
                <span>Confirmed by the venue</span>
              )}
            </p>
            {/* Name on the left, Save on the right */}
            <div className="mt-1 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1
                  title={venue.name}
                  className="text-2xl leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere] text-black sm:text-3xl"
                >
                  {venue.name}
                </h1>
                {/* Just the star and how many ratings; the reviews are further down. */}
                <a
                  href="#reviews-heading"
                  aria-label={
                    venue.review_count > 0
                      ? `Rated ${venue.average_rating.toFixed(1)} out of 5 from ${venue.review_count} ratings. See reviews`
                      : "No ratings yet"
                  }
                  className="mt-1.5 inline-flex min-h-8 items-center gap-1 text-sm"
                >
                  <Star className="h-4 w-4 fill-brand text-brand" aria-hidden />
                  {venue.review_count > 0 ? (
                    <>
                      <span className="font-bold tabular-nums text-black">{venue.average_rating.toFixed(1)}</span>
                      <span className="tabular-nums text-zinc-600">({venue.review_count.toLocaleString("en-IN")})</span>
                    </>
                  ) : (
                    <span className="text-zinc-600">New</span>
                  )}
                </a>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <LikeVenueButton venueId={venue.id} venueName={venue.name} />
                <SaveVenueButton venueId={venue.id} venueName={venue.name} variant="plain" />
              </div>
            </div>
            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-zinc-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
              {venue.address_line}
            </p>
            <section aria-label="About this arena" className="mt-4">
              <VenueGallery images={gallery} venueName={venue.name} />
              <div className="mt-4">
                <ExpandableText text={venue.description} className="text-[15px] leading-relaxed text-zinc-700" />
              </div>

              {venue.amenities.length > 0 && (
                <div className="mt-10">
                  <h2 className="text-lg font-bold text-black">Facilities</h2>
                  <ul className="mt-3 grid gap-x-6 gap-y-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3">
                    {venue.amenities.map((a) => (
                      <li key={a} className="flex items-start gap-2 text-sm text-zinc-800">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          </div>

          {games.length > 0 && (
            <section aria-labelledby="games-heading">
              <h2 id="games-heading" className="text-lg font-bold text-black">
                Open games here
              </h2>
              <ul className="mt-3 space-y-3">
                {games.map((g) => (
                  <li key={g.id}>
                    <GameCard game={g} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {[
            { id: "courts-heading", title: "Courts", rows: courts },
            { id: "prices-heading", title: "Prices", rows: prices },
          ]
            .filter((group) => group.rows.length > 0)
            .map((group) => (
              <section key={group.id} aria-labelledby={group.id}>
                <h2 id={group.id} className="text-lg font-bold text-black">
                  {group.title}
                </h2>
                <ul className="mt-3 divide-y divide-black/10 rounded-2xl border border-black/10 bg-white px-4">
                  {group.rows.map((row) => (
                    <li key={row.key} className="flex items-start justify-between gap-4 py-3.5 text-sm">
                      <span className="min-w-0">
                        <span className="block font-semibold text-black">{row.name}</span>
                        <span className="mt-0.5 block text-[13px] text-zinc-600 tabular-nums">{row.detail}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-black tabular-nums">{row.value}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </div>

        <div id="book" className="min-w-0 scroll-mt-20 lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9 lg:row-span-2 lg:row-start-1">
          <HashLanding />
          <BookingWidget venue={venue} coinBalance={coinBalance} pastBookings={countBookings(myBookings)} />
        </div>

        <div className="min-w-0 space-y-10 lg:col-span-7 xl:col-span-8">
          <section aria-labelledby="reviews-heading">
            <div className="flex items-center justify-between gap-3">
              <h2 id="reviews-heading" className="scroll-mt-24 text-lg font-bold text-black">
                Player reviews
              </h2>
              <p className="inline-flex shrink-0 items-center gap-1.5 text-sm">
                <Star className="h-4 w-4 fill-brand text-brand" />
                <span className="font-bold tabular-nums text-black">{venue.average_rating.toFixed(1)}</span>
                <span className="text-zinc-600">
                  ({venue.review_count.toLocaleString("en-IN")} {venue.review_count === 1 ? "rating" : "ratings"})
                </span>
              </p>
            </div>
            {venue.reviews.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-black/10 bg-white p-4 text-sm text-zinc-600">
                {venue.review_count > 0
                  ? "Players have only left stars so far. Written reviews will show up here."
                  : "Reviews from players who booked here will show up here."}
              </p>
            ) : (
              <div className="mt-3 space-y-4 rounded-2xl border border-black/10 bg-white p-4">
                <p className="text-sm text-zinc-600">
                  {venue.reviews.length} written {venue.reviews.length === 1 ? "review" : "reviews"}
                </p>
                {venue.reviews.map((rev) => (
                  <div key={rev.id} className="border-b border-black/5 pb-3 last:border-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-black">{rev.customer_name}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-black">
                        <Star className="h-3.5 w-3.5 fill-brand text-brand" /> {rev.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="location-heading">
            <h2 id="location-heading" className="text-lg font-bold text-black">
              Location
            </h2>
            <p className="mt-1 mb-3 text-sm text-zinc-600">{venue.address_line}</p>
            <MapView
              centerLat={venue.latitude}
              centerLng={venue.longitude}
              zoom={14}
              heightClass="h-60 lg:h-80"
              markers={[
                {
                  id: venue.id,
                  title: venue.name,
                  subtitle: venue.address_line,
                  latitude: venue.latitude,
                  longitude: venue.longitude,
                  priceLabel: `₹${venue.starting_price}`,
                },
              ]}
            />
          </section>

          {(venue.contact_phone || venue.contact_email) && (
            <section aria-labelledby="contact-heading">
              <h2 id="contact-heading" className="text-lg font-bold text-black">
                Arena contact
              </h2>
              <div className="mt-3 rounded-2xl border border-black/10 bg-white px-4 py-2">
                {venue.contact_phone && (
                  <a
                    href={`tel:${venue.contact_phone.replace(/\s+/g, "")}`}
                    className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-black tabular-nums hover:text-brand"
                  >
                    <Phone className="h-4 w-4 text-zinc-500" />
                    {venue.contact_phone}
                  </a>
                )}
                {venue.contact_email && (
                  <a
                    href={`mailto:${venue.contact_email}`}
                    className="flex min-h-11 items-center gap-2.5 break-all text-sm font-medium text-black hover:text-brand"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-zinc-500" />
                    {venue.contact_email}
                  </a>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
