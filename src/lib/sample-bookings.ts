import { istDate } from "@/lib/games";
import { SAMPLE_CHENNAI_VENUES } from "@/lib/sample-data";

const PLAN = [
  { ref: "PP-SAMPLE1", venue: "marina-kickoff-turf-velachery", day: 1, hour: 19, amount: 1630 },
  { ref: "PP-SAMPLE2", venue: "anna-nagar-shuttle-pavilion", day: 3, hour: 7, amount: 480 },
];

/**
 * Two paid bookings for trying things on your own computer, where nothing can really be booked.
 * Never on the deployed site: nobody should see a booking they didn't make.
 */
export function sampleBookings(now = Date.now()) {
  if (process.env.NODE_ENV === "production") return [];
  return PLAN.flatMap((p) => {
    const venue = SAMPLE_CHENNAI_VENUES.find((v) => v.slug === p.venue);
    const court = venue?.resources[0];
    if (!venue || !court) return [];
    const date = istDate(p.day, now);
    const start = new Date(`${date}T${String(p.hour).padStart(2, "0")}:00:00+05:30`);
    return [
      {
        id: `${p.ref}-${date}`,
        booking_reference: p.ref,
        status: "CONFIRMED",
        total_amount: p.amount,
        participant_count: 2,
        venue_id: venue.id,
        price_breakdown: { pricing_model: venue.pricing_rules[0]?.pricing_model },
        created_at: new Date(now).toISOString(),
        venues: { name: venue.name, slug: venue.slug, locality: venue.locality, city: venue.city, categories: { slug: venue.category_slug } },
        booking_items: [
          {
            start_at: start.toISOString(),
            end_at: new Date(start.getTime() + 3_600_000).toISOString(),
            venue_resources: { name: court.name, capacity: court.capacity },
          },
        ],
      },
    ];
  });
}
