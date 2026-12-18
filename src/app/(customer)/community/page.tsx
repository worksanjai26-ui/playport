import { CommunityScreen } from "@/components/customer/community-screen";
import { getCommunityFeed } from "@/services/social.service";
import { searchVenues } from "@/services/venue.service";
import { getViewer } from "@/services/viewer.service";
import { DEMO_PROFILE_SETTINGS } from "@/lib/demo/demo-data";

export const metadata = { title: "Community" };

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const viewParam = typeof params.view === "string" ? params.view : "feed";
  const initialView =
    viewParam === "reels" || viewParam === "players" ? viewParam : "feed";

  const { user: authUser, demo, realUserId } = await getViewer();
  const [{ posts, profiles }, { venues }] = await Promise.all([
    getCommunityFeed({ userId: realUserId }),
    searchVenues({ sort: "popular" }),
  ]);

  const currentUserName = authUser?.fullName ?? "PlayPort Player";
  const currentUsername = demo
    ? DEMO_PROFILE_SETTINGS.username
    : (authUser?.fullName ?? "playport.player").toLowerCase().replace(/[^a-z0-9]+/g, ".");

  return (
    <CommunityScreen
      initialPosts={posts}
      profiles={profiles}
      venues={venues}
      initialView={initialView}
      currentUserName={currentUserName}
      currentUsername={currentUsername}
    />
  );
}
