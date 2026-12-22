import { redirect } from "next/navigation";
import { CustomerNavbar } from "@/components/customer/customer-navbar";
import { MainBottomNavigation } from "@/components/customer/main-bottom-navigation";
import { MotionHelpers } from "@/components/common/motion-helpers";
import { OfflineGate } from "@/components/common/offline-gate";
import { getAdminSession, hasRole } from "@/services/auth.service";
import { getViewer } from "@/services/viewer.service";
import { getConversationsForUser } from "@/services/social.service";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user: authUser, realUserId, demo } = await getViewer();

  if (!authUser) {
    const adminSession = await getAdminSession();
    if (adminSession) {
      redirect("/admin/dashboard");
    }
    redirect("/login");
  }

  // Arena Owner accounts use the dedicated Owner Studio (/owner/*) and do not see customer Home/Explore/Booking.
  if (
    hasRole(authUser, "OWNER") &&
    !hasRole(authUser, "CUSTOMER") &&
    !hasRole(authUser, "ADMIN")
  ) {
    redirect("/owner/dashboard");
  }

  const { conversations } = await getConversationsForUser(realUserId);
  const unreadMessagesCount = conversations.reduce(
    (sum, c) => sum + (c.unread_count ?? 0),
    0
  );

  return (
    <div className="flex min-h-screen flex-col pb-20 lg:pb-0">
      <CustomerNavbar
        userEmail={authUser.email}
        userName={authUser.fullName}
        roles={authUser.roles}
        unreadMessagesCount={unreadMessagesCount}
        isDemo={demo}
      />
      <main className="flex-1">
        <OfflineGate>{children}</OfflineGate>
      </main>
      <MainBottomNavigation unreadMessagesCount={unreadMessagesCount} />
      <MotionHelpers />
    </div>
  );
}
