import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthenticatedUser();
  const isAdmin = hasRole(authUser, "ADMIN");

  // With a live database, admin pages are for admins only. Without one
  // (local preview on sample data) the preview stays open.
  if (isSupabaseConfigured()) {
    if (!authUser) redirect("/login?next=/admin/dashboard");
    if (!isAdmin) redirect("/");
  }

  return <AdminShell adminEmail={authUser?.email ?? null} isAdmin={isAdmin}>{children}</AdminShell>;
}
