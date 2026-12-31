import { redirect } from "next/navigation";
import { HomepageIntro } from "@/components/customer/homepage-intro";
import { CustomerNavbar } from "@/components/customer/customer-navbar";
import { MainBottomNavigation } from "@/components/customer/main-bottom-navigation";
import { MotionHelpers } from "@/components/common/motion-helpers";
import { PageTransition } from "@/components/common/page-transition";
import { OfflineGate } from "@/components/common/offline-gate";
import { getAdminSession, hasRole } from "@/services/auth.service";
import { getViewer } from "@/services/viewer.service";
import { getUnreadChats } from "@/services/social.service";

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

  const unreadChats = await getUnreadChats(realUserId);

  return (
    <div className="flex min-h-screen flex-col pb-24 lg:pb-0">
      <HomepageIntro />
      <CustomerNavbar
        userEmail={authUser.email}
        userName={authUser.fullName}
        roles={authUser.roles}
        unreadChats={unreadChats}
        isDemo={demo}
      />
      <main className="flex flex-1 flex-col">
        <PageTransition>
          <OfflineGate>{children}</OfflineGate>
        </PageTransition>
      </main>
      <MainBottomNavigation unreadChats={unreadChats} />
      <MotionHelpers />
    </div>
  );
}
