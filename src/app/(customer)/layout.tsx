import { CustomerNavbar } from "@/components/customer/customer-navbar";
import { CustomerFooter } from "@/components/customer/customer-footer";
import { MainBottomNavigation } from "@/components/customer/main-bottom-navigation";
import { LocationPrompt } from "@/components/common/location-prompt";
import { MotionHelpers } from "@/components/common/motion-helpers";
import { getViewer } from "@/services/viewer.service";
import { getConversationsForUser } from "@/services/social.service";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: authUser, realUserId, demo } = await getViewer();
  const { conversations } = authUser
    ? await getConversationsForUser(realUserId)
    : { conversations: [] };
  const unreadMessagesCount = conversations.reduce(
    (sum, c) => sum + (c.unread_count ?? 0),
    0
  );

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <CustomerNavbar
        userEmail={authUser?.email ?? null}
        userName={authUser?.fullName ?? null}
        roles={authUser?.roles ?? []}
        unreadMessagesCount={unreadMessagesCount}
        isDemo={demo}
      />
      <main className="flex-1">{children}</main>
      <CustomerFooter />
      <MainBottomNavigation unreadMessagesCount={unreadMessagesCount} />
      <LocationPrompt />
      <MotionHelpers />
    </div>
  );
}
