import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  MapPin,
  Star,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import { BookingWidget } from "@/components/customer/booking-widget";
import { TrackRecentlyViewed } from "@/components/customer/recently-viewed";
import { VenueBookBar } from "@/components/customer/venue-book-bar";
import { ExpandableText } from "@/components/ui/expandable-text";
import { sportColour } from "@/lib/sport-colour";
import { VenueGallery } from "@/components/customer/venue-gallery";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import { LikeVenueButton } from "@/components/customer/like-venue-button";
import { MapView } from "@/components/common/map-view";
import { getVenueByIdOrSlug } from "@/services/venue.service";
import { getCustomerBookings } from "@/services/booking.service";
import { getViewer } from "@/services/viewer.service";
import { DEMO_BOOKINGS } from "@/lib/demo/demo-data";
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

  // Coins the player can put towards this booking (the server checks again when booking).
  const myBookings = viewer.realUserId ? await getCustomerBookings(viewer.realUserId) : viewer.demo ? DEMO_BOOKINGS : [];
  const coinBalance = buildWallet(myBookings).balance;

  const gallery = Array.from(new Set([venue.primary_image_url, ...venue.images].filter(Boolean)));

  // Courts and prices as small colour tiles (PlayPort orange, black, warm tint), in one row.
  const tiles = [
    ...venue.resources.map((res) => ({
      key: res.id,
      title: res.name,
      lead: `${res.resource_type} · up to ${res.capacity} players`,
      body: res.description ?? `${res.slot_duration_minutes}-minute slots`,
    })),
    ...venue.pricing_rules.map((r) => {
      const unit = PRICE_UNIT[r.pricing_model];
      const extras = [
        r.peak_hour_price ? `Peak ${formatINR(r.peak_hour_price)}` : null,
        r.weekend_price ? `Weekend ${formatINR(r.weekend_price)}` : null,
      ].filter(Boolean);
      return {
        key: r.id,
        title: `${formatINR(r.base_price)}${unit ? ` / ${unit}` : ""}`,
        lead: r.name,
        body: extras.length > 0 ? extras.join(" · ") : "Same price all week",
      };
    }),
  ];
  const TILE_STYLES = [
    "bg-brand text-white [--num:rgba(255,255,255,0.18)] [--sub:rgba(255,255,255,0.85)]",
    "bg-white text-black border border-black/10 [--num:rgba(255,85,0,0.14)] [--sub:rgb(82,82,91)]",
    "bg-brand-tint text-black border border-brand/25 [--num:rgba(255,85,0,0.16)] [--sub:rgb(82,82,91)]",
  ];

  return (
    <div className="sport-sprinkle" style={{ "--sport": sportColour(venue.category_slug) } as React.CSSProperties}>
    <div className="mx-auto max-w-7xl px-4 pt-2 pb-28 sm:px-6 sm:pt-4 lg:pb-8">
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
      <Link
        href="/explore"
        className="-ml-1 inline-flex min-h-10 items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wider text-zinc-600 hover:text-black"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Explore
      </Link>

      {/* Header: sport and booking type, the arena's full name, then where it is. */}
      <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-medium text-zinc-600">
        <span className="font-semibold text-brand">{venue.category_name}</span>
        <span aria-hidden>·</span>
        {venue.booking_mode === "INSTANT" ? (
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Instant booking
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-brand" /> Confirmed by the venue
          </span>
        )}
      </p>
      {/* Name on the left, Save on the right */}
      <div className="mt-1 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1
            title={venue.name}
            className="mask-reveal-text font-display text-[clamp(20px,6.6vw,26px)] [overflow-wrap:anywhere] leading-[1.1] font-extrabold uppercase tracking-tight text-black sm:text-4xl"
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
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        {venue.address_line}
      </p>

      <div className="mt-4">
        <VenueGallery images={gallery} venueName={venue.name} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          <section aria-label="About this arena">
            <ExpandableText text={venue.description} className="text-[15px] leading-relaxed text-zinc-700" />

            {venue.amenities.length > 0 && (
              <div className="mt-4">
                <h2 className="text-sm font-bold text-black">Facilities &amp; amenities</h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {venue.amenities.map((a) => (
                    <li
                      key={a}
                      className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-black" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section aria-labelledby="courts-heading">
            <h2 id="courts-heading" className="text-sm font-bold text-black">
              Courts &amp; prices
            </h2>
            <ul className="no-scrollbar -mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
              {tiles.map((t, n) => (
                <li
                  key={t.key}
                  className={`relative flex min-h-36 w-[62%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl p-3.5 sm:w-[38%] lg:w-auto ${TILE_STYLES[n % 3]}`}
                >
                  <span
                    aria-hidden
                    className="pointer-events-none absolute top-3 right-3 font-display text-3xl leading-none font-extrabold text-[var(--num)] tabular-nums"
                  >
                    {String(n + 1).padStart(2, "0")}
                  </span>
                  <p className="relative pr-11 text-base leading-tight font-bold tabular-nums">{t.title}</p>
                  <p className="relative mt-auto pt-3 text-xs font-semibold">{t.lead}</p>
                  <p className="relative mt-0.5 line-clamp-2 text-xs text-[var(--sub)] tabular-nums">{t.body}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div id="book" className="min-w-0 scroll-mt-20 lg:col-span-4">
          <BookingWidget venue={venue} coinBalance={coinBalance} />
        </div>
      </div>

      {/* After booking: rating and reviews, then location, then contact. */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="min-w-0 rounded-2xl border border-black/10 bg-white p-5 lg:col-span-7" aria-labelledby="reviews-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="reviews-heading" className="scroll-mt-24 font-display text-xl font-extrabold uppercase text-black">
              Player reviews
            </h2>
            <p className="inline-flex shrink-0 items-center gap-1.5 text-sm">
              <Star className="h-4 w-4 fill-brand text-brand" />
              <span className="font-bold tabular-nums text-black">{venue.average_rating.toFixed(1)}</span>
              <span className="text-zinc-600">({venue.review_count})</span>
            </p>
          </div>
          {venue.reviews.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600">
              Reviews from players who booked here will show up here.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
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

        <div className="min-w-0 space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-black/10 bg-white p-5" aria-labelledby="location-heading">
            <h2 id="location-heading" className="font-display text-xl font-extrabold uppercase text-black">
              Location
            </h2>
            <p className="mt-1 mb-3 text-sm text-zinc-600">{venue.address_line}</p>
            <MapView
              centerLat={venue.latitude}
              centerLng={venue.longitude}
              zoom={14}
              heightClass="h-60"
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
            <section className="rounded-2xl border border-black/10 bg-white p-5" aria-labelledby="contact-heading">
              <h2 id="contact-heading" className="font-display text-xl font-extrabold uppercase text-black">
                Arena contact
              </h2>
              <div className="mt-2 space-y-1">
                {venue.contact_phone && (
                  <a
                    href={`tel:${venue.contact_phone.replace(/\s+/g, "")}`}
                    className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-black tabular-nums hover:text-brand"
                  >
                    <Phone className="h-4 w-4 text-brand" />
                    {venue.contact_phone}
                  </a>
                )}
                {venue.contact_email && (
                  <a
                    href={`mailto:${venue.contact_email}`}
                    className="flex min-h-11 items-center gap-2.5 break-all text-sm font-medium text-black hover:text-brand"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-brand" />
                    {venue.contact_email}
                  </a>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
