import { notFound } from "next/navigation";
import { UserProfile } from "@/components/customer/user-profile-view";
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
  const { profile, posts } = await getSocialUserProfile(decoded);

  if (!profile) {
    notFound();
  }

  return <UserProfile profile={profile} posts={posts} />;
}
