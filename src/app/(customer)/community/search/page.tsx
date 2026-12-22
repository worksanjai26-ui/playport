import { CommunitySearchScreen } from "@/components/customer/community-search-screen";
import { getCommunityFeed } from "@/services/social.service";
import { getViewer } from "@/services/viewer.service";

export const metadata = { title: "Search Community" };

export default async function CommunitySearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const [{ q = "" }, { realUserId }] = await Promise.all([searchParams, getViewer()]);
  const { posts, profiles } = await getCommunityFeed({ postType: "POST", userId: realUserId });
  return <CommunitySearchScreen initialQuery={q} posts={posts} profiles={profiles} />;
}
