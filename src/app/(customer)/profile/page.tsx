import { ProfileScreen } from "@/components/customer/profile-screen";
import type { RawProfileBooking } from "@/components/customer/booking-history";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getCustomerBookings } from "@/services/booking.service";
import {
  getCommunityFeed,
  getExtendedProfileSettings,
} from "@/services/social.service";
import { searchVenues } from "@/services/venue.service";

export default async function CustomerProfilePage() {
  const authUser = await getAuthenticatedUser();
  const [bookings, settings, { posts }, { venues }] = await Promise.all([
    authUser ? getCustomerBookings(authUser.userId) : Promise.resolve([]),
    getExtendedProfileSettings(authUser?.userId, authUser?.fullName),
    getCommunityFeed({ userId: authUser?.userId }),
    searchVenues({ sort: "popular" }),
  ]);

  return (
    <ProfileScreen
      authenticated={Boolean(authUser)}
      fullName={authUser ? authUser.fullName : "Guest Explorer"}
      email={authUser ? authUser.email : ""}
      roles={authUser?.roles ?? ["GUEST"]}
      initialSettings={settings}
      bookings={bookings as RawProfileBooking[]}
      posts={posts}
      savedVenues={venues.slice(0, 4)}
    />
  );
}
