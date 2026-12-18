import { MessageCircle } from "lucide-react";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
import { MessagesScreen } from "@/components/customer/messages-screen";
import { getViewer } from "@/services/viewer.service";
import { getConversationsForUser } from "@/services/social.service";

export const metadata = { title: "Messages" };

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tabParam = typeof params.tab === "string" ? params.tab : "direct";
  const initialTab = tabParam === "arena" ? "arena" : "direct";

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
  const { conversations } = await getConversationsForUser(realUserId);

  return (
    <MessagesScreen
      initialConversations={conversations}
      initialTab={initialTab}
    />
  );
}
