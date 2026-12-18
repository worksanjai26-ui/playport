import { MessageCircle } from "lucide-react";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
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
  if (!user) {
    return (
      <SignInPrompt
        icon={MessageCircle}
        title="Your messages"
        body="Log in to chat with arenas about your bookings and message other players."
        perks={["Ask arenas about slots and amenities", "Get booking updates in one inbox", "Find teammates and plan games"]}
        next="/messages"
      />
    );
  }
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
