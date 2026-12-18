import { UserRound } from "lucide-react";
import { ProfileScreen } from "@/components/customer/profile-screen";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
import { ThemeSwitchRow } from "@/components/ui/theme-toggle";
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
  if (!authUser) {
    return (
      <SignInPrompt
        icon={UserRound}
        title="Your PlayPort profile"
        body="Log in to see your bookings, saved arenas and posts in one place."
        perks={["Track upcoming and past bookings", "Save arenas and offers for later", "Post highlights and follow players"]}
        next="/profile"
      >
        <div className="mt-4 rounded-2xl border border-black/10 bg-white px-5 py-4">
          <ThemeSwitchRow />
        </div>
      </SignInPrompt>
    );
  }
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
      fullName={authUser.fullName}
      avatarUrl={demo ? DEMO_AVATAR : null}
      roles={authUser.roles}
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
