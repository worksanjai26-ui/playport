import { redirect } from "next/navigation";
import { AdminConsoleClient, type AdminSection } from "@/components/admin/admin-console-client";
import { isAdminSite } from "@/lib/admin-site";
import { getAdminSnapshot } from "@/services/admin.service";
import { getAdminSession } from "@/services/auth.service";
import { getReports } from "@/services/report.service";

export async function renderAdminSection(section: AdminSection, children?: Promise<React.ReactNode>) {
  // Checked here too, before reading anything: a page can be asked for without its layout.
  const session = await getAdminSession();
  if (!session) redirect("/login?portal=owner");
  const [snapshot, reports, extra] = await Promise.all([getAdminSnapshot(), getReports(), children]);

  return (
    <AdminConsoleClient
      section={section}
      adminEmail={session.email}
      initialUsers={snapshot.users}
      initialOwners={snapshot.owners}
      initialBookings={snapshot.bookings}
      initialVenues={snapshot.venues}
      initialReports={reports}
      initialAudits={snapshot.audits}
      initialAdminEmails={snapshot.adminEmails}
      primaryAdminEmails={snapshot.primaryAdminEmails}
      gdriveStatus={snapshot.gdriveStatus}
      source={snapshot.source}
      oneAdmin={isAdminSite()}
    >
      {extra}
    </AdminConsoleClient>
  );
}
