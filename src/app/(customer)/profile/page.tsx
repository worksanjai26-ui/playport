import { UserRound } from "lucide-react";
import { ProfileScreen } from "@/components/customer/profile-screen";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
import type { RawProfileBooking } from "@/components/customer/booking-history";
import { inviteFor, type BookingRow } from "@/lib/invites";
import { getGames } from "@/services/game.service";
import { getCustomerBookings } from "@/services/booking.service";
import {
  getCommunityFeed,
  getExtendedProfileSettings,
} from "@/services/social.service";
import { getFollowCounts } from "@/services/follow.service";
import { searchVenues } from "@/services/venue.service";
import { getViewer } from "@/services/viewer.service";
import {
  DEMO_AVATAR,
  DEMO_BOOKINGS,
  DEMO_PROFILE_SETTINGS,
  DEMO_STATS,
} from "@/lib/demo/demo-data";

export const metadata = { title: "Profile" };

export default async function CustomerProfilePage() {
  const { user: authUser, demo, realUserId } = await getViewer();
  if (!authUser) {
    return (
      <SignInPrompt
        icon={UserRound}
        title="Your PlayPort profile"
        body="Log in to see your bookings, saved arenas and posts in one place."
        perks={["Track upcoming and past bookings", "Save arenas and offers for later", "Post moments and follow players"]}
        next="/profile"
      />
    );
  }
  const [bookings, settings, { posts }, { venues }, follows, allGames] = await Promise.all([
    realUserId
      ? getCustomerBookings(realUserId)
      : Promise.resolve(demo ? DEMO_BOOKINGS : []),
    demo
      ? Promise.resolve(DEMO_PROFILE_SETTINGS)
      : getExtendedProfileSettings(realUserId, authUser?.fullName),
    getCommunityFeed({ userId: realUserId }),
    searchVenues({ sort: "popular" }),
    realUserId ? getFollowCounts(realUserId) : Promise.resolve(demo ? DEMO_STATS : { followers: 0, following: 0 }),
    getGames(realUserId),
  ]);

  const games = allGames.filter((g) => g.players.some((p) => p.id === realUserId));
  const hosted = games.filter((g) => g.host_id === realUserId);
  const invites = Object.fromEntries(
    (bookings as BookingRow[]).flatMap((b) => {
      const invite = inviteFor(b, hosted);
      return invite ? [[b.id, invite]] : [];
    })
  );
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
      invites={invites}
      games={games}
      userPosts={userPosts}
      savedPosts={demo ? posts.filter((p) => p.author_id !== authUser?.userId).slice(0, 4) : posts.filter((p) => p.saved_by_me)}
      likedPosts={demo ? posts.filter((p) => p.author_id !== authUser?.userId).slice(2, 6) : posts.filter((p) => p.liked_by_me)}
      savedVenues={venues}
      followers={follows.followers}
      following={follows.following}
    />
  );
}
