import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getAdminSession } from "@/services/auth.service";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const adminSession = await getAdminSession();

  if (!adminSession) {
    redirect("/login?portal=owner");
  }

  return (
    <AdminShell adminEmail={adminSession.email} isAdmin={true}>
      {children}
    </AdminShell>
  );
}
