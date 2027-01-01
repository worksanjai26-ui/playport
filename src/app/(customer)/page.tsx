import { HomeScreen } from "@/components/customer/home-screen";
import { DEMO_BOOKINGS } from "@/lib/demo/demo-data";
import { getCustomerBookings } from "@/services/booking.service";
import { getHomeFeedItems } from "@/services/social.service";
import { getCategories, searchVenues } from "@/services/venue.service";
import { getViewer } from "@/services/viewer.service";
import { homeHeadline } from "@/lib/home-headline";
import { gamesThisMonth } from "@/lib/play-streak";
import { getReferralBonuses } from "@/services/referral.service";
import { buildWallet } from "@/lib/wallet";
import type { RateableBooking } from "@/components/customer/rate-last-game";

export default async function CustomerHomePage() {
  const { demo, realUserId, user } = await getViewer();
  const [{ categories }, { venues }, { items: feedItems }, bookings, bonuses] =
    await Promise.all([
      getCategories(),
      searchVenues({ sort: "popular" }),
      getHomeFeedItems(realUserId),
      realUserId
        ? getCustomerBookings(realUserId)
        : Promise.resolve(demo ? DEMO_BOOKINGS : []),
      getReferralBonuses(realUserId),
    ]);

  // "Book again": distinct venues from past bookings, most recent first.
  const bookedVenueIds = [
    ...new Set(
      (bookings as Array<{ venue_id?: string | null }>)
        .map((b) => b.venue_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];
  const bookAgainVenues = bookedVenueIds
    .map((id) => venues.find((v) => v.id === id))
    .filter((v): v is (typeof venues)[number] => Boolean(v))
    .slice(0, 8);

  // Ask about the most recent game played that has no rating yet.
  type Row = {
    id: string;
    status?: string;
    venue_id?: string | null;
    venues?: { name?: string | null } | null;
    booking_items?: Array<{ start_at?: string; venue_resources?: { name?: string | null } | null }> | null;
    reviews?: unknown;
  };
  const lastPlayed = (bookings as Row[])
    .filter((b) => b.status === "COMPLETED" && b.venue_id && b.booking_items?.[0]?.start_at)
    .filter((b) => !(Array.isArray(b.reviews) ? b.reviews.length : b.reviews))
    .sort((a, b) => b.booking_items![0].start_at!.localeCompare(a.booking_items![0].start_at!))[0];
  const rateBooking: RateableBooking | null = lastPlayed
    ? {
        id: lastPlayed.id,
        venueId: lastPlayed.venue_id!,
        venueName: lastPlayed.venues?.name ?? "Your arena",
        resource: lastPlayed.booking_items![0].venue_resources?.name ?? null,
        startAt: lastPlayed.booking_items![0].start_at!,
      }
    : null;

  return (
    <HomeScreen
      categories={categories}
      items={feedItems}
      bookAgainVenues={bookAgainVenues}
      popularVenues={venues.slice(0, 8)}
      venues={venues}
      wallet={buildWallet(bookings, new Date(), bonuses)}
      gamesPlayed={gamesThisMonth(bookings)}
      rateBooking={rateBooking}
      playerName={user?.fullName ?? ""}
      headline={homeHeadline()}
    />
  );
}
