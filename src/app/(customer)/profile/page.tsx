import { ProfileScreen } from "@/components/customer/profile-screen";
import type { RawProfileBooking } from "@/components/customer/booking-history";
import { getCustomerBookings } from "@/services/booking.service";
import {
  getCommunityFeed,
  getExtendedProfileSettings,
} from "@/services/social.service";
import { searchVenues } from "@/services/venue.service";
import { getViewer } from "@/services/viewer.service";
import {
  DEMO_AVATAR,
  DEMO_BOOKINGS,
  DEMO_PROFILE_SETTINGS,
  DEMO_STATS,
} from "@/lib/demo/demo-data";

export default async function CustomerProfilePage() {
  const { user: authUser, demo, realUserId } = await getViewer();
  const [bookings, settings, { posts }, { venues }] = await Promise.all([
    realUserId
      ? getCustomerBookings(realUserId)
      : Promise.resolve(demo ? DEMO_BOOKINGS : []),
    demo
      ? Promise.resolve(DEMO_PROFILE_SETTINGS)
      : getExtendedProfileSettings(realUserId, authUser?.fullName),
    getCommunityFeed({ userId: realUserId }),
    searchVenues({ sort: "popular" }),
  ]);

  const userPosts = authUser ? posts.filter((p) => p.author_id === authUser.userId) : [];

  return (
    <ProfileScreen
      authenticated={Boolean(authUser)}
      demo={demo}
      fullName={authUser ? authUser.fullName : "Guest Explorer"}
      avatarUrl={demo ? DEMO_AVATAR : null}
      roles={authUser?.roles ?? ["GUEST"]}
      initialSettings={settings}
      bookings={bookings as RawProfileBooking[]}
      userPosts={userPosts}
      savedPosts={demo ? posts.filter((p) => p.author_id !== authUser?.userId).slice(0, 4) : posts.filter((p) => p.saved_by_me)}
      likedPosts={demo ? posts.filter((p) => p.author_id !== authUser?.userId).slice(2, 6) : posts.filter((p) => p.liked_by_me)}
      savedVenues={venues.slice(0, 4)}
      followers={demo ? DEMO_STATS.followers : 0}
      following={demo ? DEMO_STATS.following : 0}
    />
  );
}
