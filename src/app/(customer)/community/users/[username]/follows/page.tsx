import { notFound, redirect } from "next/navigation";
import { FollowListScreen } from "@/components/customer/follow-list-screen";
import { getFollowLists } from "@/services/follow.service";
import { getViewer } from "@/services/viewer.service";

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return { title: `Followers of @${decodeURIComponent(username)}` };
}

export default async function FollowsPage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ username }, { tab }, viewer] = await Promise.all([params, searchParams, getViewer()]);
  if (!viewer.realUserId) redirect("/login");
  const lists = await getFollowLists(decodeURIComponent(username), viewer.realUserId);
  if (!lists) notFound();
  return <FollowListScreen {...lists} initialTab={tab === "following" ? "following" : "followers"} />;
}
