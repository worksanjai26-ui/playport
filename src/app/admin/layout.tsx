import { AdminShell } from "@/components/admin/admin-shell";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthenticatedUser();
  const isAdmin = hasRole(authUser, "ADMIN");

  return (
    <AdminShell adminEmail={authUser?.email ?? null} isAdmin={isAdmin}>
      {children}
    </AdminShell>
  );
}
