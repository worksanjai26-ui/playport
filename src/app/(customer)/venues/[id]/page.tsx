import { notFound } from "next/navigation";
import { Reveal } from "@/components/ui/reveal";
import Image from "next/image";
import Link from "next/link";
import {
  MapPin,
  Star,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  ArrowLeft,
  Layers,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BookingWidget } from "@/components/customer/booking-widget";
import { TrackRecentlyViewed } from "@/components/customer/recently-viewed";
import { VenueBookBar } from "@/components/customer/venue-book-bar";
import { LeafletMap } from "@/components/common/leaflet-map";
import { getVenueByIdOrSlug } from "@/services/venue.service";
import { formatINR } from "@/lib/utils";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function VenueDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { venue } = await getVenueByIdOrSlug(id);

  if (!venue) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-28 sm:px-6 lg:pb-8">
      <VenueBookBar startingPrice={venue.starting_price} />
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
        className="mb-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-600 hover:text-black"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Explore
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">{venue.category_name}</Badge>
            {venue.is_sample && <Badge variant="warning">Sample Listing</Badge>}
            <Badge variant={venue.booking_mode === "INSTANT" ? "success" : "default"}>
              {venue.booking_mode === "INSTANT" ? "Instant Confirmation" : "Owner Approval"}
            </Badge>
          </div>
          <h1 className="mt-2 font-display text-4xl font-extrabold uppercase tracking-tight text-black">
            {venue.name}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-600">
            <MapPin className="h-4 w-4 text-brand" />
            {venue.address_line}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-4 py-2.5 shadow-xs">
          <Star className="h-5 w-5 fill-brand text-brand" />
          <div>
            <span className="text-lg font-bold tabular-nums text-black">
              {venue.average_rating.toFixed(1)}
            </span>
            <span className="ml-1.5 text-xs text-zinc-500">
              ({venue.review_count} reviews)
            </span>
          </div>
        </div>
      </div>

      {/* Hero Visual */}
      <div className="mt-6 relative h-72 sm:h-96 w-full overflow-hidden rounded-3xl bg-[#09090B] shadow-md">
        <Image
          src={venue.primary_image_url}
          alt={venue.name}
          fill
          className="object-cover"
          priority
        />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8 space-y-8">
          <section className="rounded-2xl border border-black/10 bg-white p-6">
            <h2 className="font-display text-2xl font-extrabold uppercase text-black">
              About this Arena
            </h2>
            <p className="prose-width mt-2 text-sm leading-relaxed text-zinc-700">
              {venue.description}
            </p>

            {venue.amenities.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Facilities &amp; Amenities
                </h3>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {venue.amenities.map((a) => (
                    <div key={a} className="flex items-center gap-2 text-sm font-medium text-zinc-800">
                      <CheckCircle2 className="h-4 w-4 text-brand shrink-0" />
                      {a}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-brand" />
              <h2 className="font-display text-2xl font-extrabold uppercase text-black">
                Courts, Turfs &amp; Pricing Matrix
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {venue.resources.map((res) => (
                <div key={res.id} className="rounded-xl border border-black/10 p-4">
                  <p className="font-bold text-black">{res.name}</p>
                  <p className="text-xs text-zinc-500">
                    {res.resource_type} • Max {res.capacity} • {res.slot_duration_minutes}m
                  </p>
                  {res.description && (
                    <p className="mt-1.5 text-xs text-zinc-600">{res.description}</p>
                  )}
                </div>
              ))}
            </div>

            {/* Phones: one readable card per pricing plan instead of a cramped table */}
            <ul className="space-y-2 pt-2 sm:hidden">
              {venue.pricing_rules.map((r) => (
                <li key={r.id} className="rounded-xl border border-black/10 p-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-semibold text-black">{r.name}</p>
                    <p className="text-sm font-bold text-black tabular-nums">{formatINR(r.base_price)}</p>
                  </div>
                  <p className="text-xs text-zinc-600">{r.pricing_model.toLowerCase().replace(/_/g, " ")}</p>
                  <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-zinc-50 px-2.5 py-1.5">
                      <dt className="text-zinc-600">Peak hours</dt>
                      <dd className="font-semibold text-black tabular-nums">{r.peak_hour_price ? formatINR(r.peak_hour_price) : "Same as base"}</dd>
                    </div>
                    <div className="rounded-lg bg-zinc-50 px-2.5 py-1.5">
                      <dt className="text-zinc-600">Weekend</dt>
                      <dd className="font-semibold text-black tabular-nums">{r.weekend_price ? formatINR(r.weekend_price) : "Same as base"}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto pt-2 sm:block">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/10 text-zinc-600 uppercase">
                    <th className="pb-2 font-bold">Rule</th>
                    <th className="pb-2 font-bold">Model</th>
                    <th className="pb-2 font-bold">Base</th>
                    <th className="pb-2 font-bold">Peak</th>
                    <th className="pb-2 font-bold">Weekend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {venue.pricing_rules.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 font-bold text-black">{r.name}</td>
                      <td className="py-2.5 text-zinc-600">{r.pricing_model}</td>
                      <td className="py-2.5 font-bold tabular-nums">{formatINR(r.base_price)}</td>
                      <td className="py-2.5 tabular-nums">
                        {r.peak_hour_price ? formatINR(r.peak_hour_price) : "—"}
                      </td>
                      <td className="py-2.5 tabular-nums">
                        {r.weekend_price ? formatINR(r.weekend_price) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <Reveal as="h2" className="flex items-center gap-2 font-display text-xl font-extrabold uppercase text-black">
                <Clock className="h-4 w-4 text-brand" /> Operating Hours (IST)
              </Reveal>
              <div className="mt-3 space-y-1.5 text-xs">
                {venue.operating_hours.map((h) => (
                  <div key={h.day_of_week} className="flex justify-between text-zinc-600">
                    <span className="font-bold text-black">
                      {DAYS[h.day_of_week]}
                    </span>
                    <span className="tabular-nums">
                      {h.is_closed ? "Closed" : `${h.open_time} – ${h.close_time}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-black/10 bg-white p-6">
              <h2 className="font-display text-xl font-extrabold uppercase text-black">
                Arena Contact
              </h2>
              <div className="mt-3 space-y-2.5 text-sm text-zinc-600">
                {venue.contact_phone && (
                  <p className="flex items-center gap-2 text-xs font-medium tabular-nums">
                    <Phone className="h-4 w-4 text-brand" />
                    {venue.contact_phone}
                  </p>
                )}
                {venue.contact_email && (
                  <p className="flex items-center gap-2 text-xs">
                    <Mail className="h-4 w-4 text-brand" />
                    {venue.contact_email}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-6">
            <h2 className="mb-3 font-display text-2xl font-extrabold uppercase text-black">
              Location Map
            </h2>
            <LeafletMap
              centerLat={venue.latitude}
              centerLng={venue.longitude}
              zoom={14}
              heightClass="h-72"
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

          <section className="rounded-2xl border border-black/10 bg-white p-6">
            <h2 className="font-display text-2xl font-extrabold uppercase text-black">
              Player Reviews
            </h2>
            {venue.reviews.length === 0 ? (
              <p className="mt-2 text-sm text-zinc-500">
                Verified customer reviews appear here after completed bookings.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {venue.reviews.map((rev) => (
                  <div key={rev.id} className="border-b border-black/5 pb-3 last:border-0">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-black">
                        {rev.customer_name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-black">
                        <Star className="h-3.5 w-3.5 fill-brand" /> {rev.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-600">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div id="book" className="min-w-0 scroll-mt-20 lg:col-span-4">
          <BookingWidget venue={venue} />
        </div>
      </div>
    </div>
  );
}
