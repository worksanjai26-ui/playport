import { MessagesScreen } from "@/components/customer/messages-screen";
import { getViewer } from "@/services/viewer.service";
import { getCommunityFeed, getConversationsForUser } from "@/services/social.service";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tabParam = typeof params.tab === "string" ? params.tab : "arena";
  const initialTab = tabParam === "direct" ? "direct" : "arena";

  const { user, realUserId } = await getViewer();
  const [{ conversations }, { profiles }] = await Promise.all([
    getConversationsForUser(realUserId),
    getCommunityFeed({ userId: realUserId }),
  ]);

  return (
    <MessagesScreen
      initialConversations={conversations}
      discoverPlayers={profiles.filter((p) => p.id !== user?.userId && p.full_name !== user?.fullName)}
      initialTab={initialTab}
    />
  );
}
