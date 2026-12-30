import { notFound } from "next/navigation";
import { UserProfile } from "@/components/customer/user-profile-view";
import { getGames } from "@/services/game.service";
import { getViewer } from "@/services/viewer.service";
import { getSocialUserProfile } from "@/services/social.service";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return { title: `@${decodeURIComponent(username)}` };
}

export default async function CommunityUserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const decoded = decodeURIComponent(username);
  const viewer = await getViewer();
  const { profile, posts } = await getSocialUserProfile(decoded, viewer.realUserId);

  if (!profile) {
    notFound();
  }

  const games = (await getGames(viewer.realUserId)).filter((g) => g.host_id === profile.id && g.status === "OPEN");

  return <UserProfile profile={profile} posts={posts} games={games} isMe={profile.id === viewer.realUserId} />;
}
