import { CommunityScreen } from "@/components/customer/community-screen";
import { getCommunityFeed } from "@/services/social.service";
import { searchVenues } from "@/services/venue.service";
import { getViewer } from "@/services/viewer.service";

export const metadata = { title: "Community" };

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const viewParam = typeof params.view === "string" ? params.view : "feed";
  const initialView = viewParam === "players" ? "players" : "feed";

  const { user: authUser, realUserId } = await getViewer();
  const [{ posts, profiles }, { venues }] = await Promise.all([
    getCommunityFeed({ postType: "POST", userId: realUserId }),
    searchVenues({ sort: "popular" }),
  ]);

  const currentUserName = authUser?.fullName ?? "PlayPort Player";
  const currentUsername = (authUser?.fullName ?? "playport.player")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".");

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
