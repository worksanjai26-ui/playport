import { CommunityScreen } from "@/components/customer/community-screen";
import { getCommunityFeed, getExtendedProfileSettings } from "@/services/social.service";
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
  const [{ posts, profiles }, { venues }, settings] = await Promise.all([
    getCommunityFeed({ postType: "POST", userId: realUserId }),
    searchVenues({ sort: "popular" }),
    getExtendedProfileSettings(realUserId, authUser?.fullName),
  ]);

  const currentUserName = authUser?.fullName ?? "PlayPort Player";
  // The @username the player chose at sign-up.
  const currentUsername = settings.username;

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
