import { MessageCircle } from "lucide-react";
import { SignInPrompt } from "@/components/common/sign-in-prompt";
import { MessagesScreen } from "@/components/customer/messages-screen";
import { getViewer } from "@/services/viewer.service";
import { getConversationsForUser, getExtendedProfileSettings, getSocialUserProfile } from "@/services/social.service";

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
        next={typeof params.to === "string" ? `/messages?to=${encodeURIComponent(params.to)}` : "/messages"}
      />
    );
  }
  // "Message" on a player's profile lands here with ?to=<username>: open their chat.
  const to = typeof params.to === "string" ? params.to : null;
  const [{ conversations }, target, settings] = await Promise.all([
    getConversationsForUser(realUserId),
    to ? getSocialUserProfile(to).then((r) => r.profile) : Promise.resolve(null),
    getExtendedProfileSettings(realUserId, user.fullName),
  ]);

  return (
    <MessagesScreen
      initialConversations={conversations}
      myName={user.fullName}
      myPhoto={settings.avatar_url ?? null}
      initialTab={target ? "direct" : initialTab}
      openChatId={typeof params.chat === "string" ? params.chat : null}
      openWith={
        target
          ? { id: target.id, username: target.username, name: target.full_name, avatarUrl: target.avatar_url }
          : null
      }
    />
  );
}
