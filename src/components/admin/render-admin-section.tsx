import { AdminConsoleClient, type AdminSection } from "@/components/admin/admin-console-client";
import { getAdminSnapshot } from "@/services/admin.service";
import { getAdminSession } from "@/services/auth.service";

export async function renderAdminSection(section: AdminSection) {
  const [session, snapshot] = await Promise.all([
    getAdminSession(),
    getAdminSnapshot(),
  ]);

  return (
    <AdminConsoleClient
      section={section}
      adminEmail={session?.email ?? "admin"}
      initialUsers={snapshot.users}
      initialOwners={snapshot.owners}
      initialBookings={snapshot.bookings}
      initialVenues={snapshot.venues}
      initialAudits={snapshot.audits}
      initialAdminEmails={snapshot.adminEmails}
      primaryAdminEmails={snapshot.primaryAdminEmails}
      gdriveStatus={snapshot.gdriveStatus}
      source={snapshot.source}
    />
  );
}
