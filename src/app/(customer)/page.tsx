import { CustomerFooter } from "@/components/customer/customer-footer";
import { HomepageIntro } from "@/components/customer/homepage-intro";
import { HomeScreen } from "@/components/customer/home-screen";
import { DEMO_BOOKINGS } from "@/lib/demo/demo-data";
import { getCustomerBookings } from "@/services/booking.service";
import { getHomeFeedItems } from "@/services/social.service";
import { getCategories, searchVenues } from "@/services/venue.service";
import { getViewer } from "@/services/viewer.service";

export default async function CustomerHomePage() {
  const { demo, realUserId } = await getViewer();
  const [{ categories }, { venues }, { items: feedItems }, bookings] =
    await Promise.all([
      getCategories(),
      searchVenues({ sort: "popular" }),
      getHomeFeedItems(realUserId),
      realUserId
        ? getCustomerBookings(realUserId)
        : Promise.resolve(demo ? DEMO_BOOKINGS : []),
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

  return (
    <>
      <HomepageIntro>
        <HomeScreen
          categories={categories}
          items={feedItems}
          bookAgainVenues={bookAgainVenues}
          popularVenues={venues.slice(0, 8)}
          venues={venues}
        />
      </HomepageIntro>
      {/* The full site footer lives on Home only; other screens end cleanly above the tab bar. */}
      <CustomerFooter />
    </>
  );
}
