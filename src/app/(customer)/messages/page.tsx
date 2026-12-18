import { MessagesScreen } from "@/components/customer/messages-screen";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getCommunityFeed, getConversationsForUser } from "@/services/social.service";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tabParam = typeof params.tab === "string" ? params.tab : "arena";
  const initialTab = tabParam === "direct" ? "direct" : "arena";

  const authUser = await getAuthenticatedUser();
  const [{ conversations }, { profiles }] = await Promise.all([
    getConversationsForUser(authUser?.userId),
    getCommunityFeed({ userId: authUser?.userId }),
  ]);

  return (
    <MessagesScreen
      initialConversations={conversations}
      discoverPlayers={profiles}
      initialTab={initialTab}
    />
  );
}
