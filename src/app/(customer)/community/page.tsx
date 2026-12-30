import { CommunityScreen } from "@/components/customer/community-screen";
import { getCommunityFeed } from "@/services/social.service";
import { toInviteBooking, type BookingRow } from "@/lib/invites";
import { getCustomerBookings } from "@/services/booking.service";
import { getGames } from "@/services/game.service";
import { getViewer } from "@/services/viewer.service";

export const metadata = { title: "Community" };

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ q?: string; tab?: string; post?: string }> }) {
  const [{ q = "", tab, post }, { realUserId }] = await Promise.all([searchParams, getViewer()]);
  const [{ posts, profiles }, games, bookings] = await Promise.all([
    getCommunityFeed({ postType: "POST", userId: realUserId }),
    getGames(realUserId),
    realUserId ? getCustomerBookings(realUserId) : [],
  ]);

  const initialTab = q || post || tab === "posts" ? "posts" : "games";

  return (
    <CommunityScreen
      initialPosts={posts}
      profiles={profiles}
      initialQuery={q}
      games={games}
      inviteBookings={(bookings as BookingRow[]).flatMap((b) => toInviteBooking(b) ?? [])}
      userId={realUserId ?? ""}
      key={`${initialTab}-${q}`}
    />
  );
}
