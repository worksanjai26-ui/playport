import { redirect } from "next/navigation";
import { OwnerShell } from "@/components/owner/owner-shell";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthenticatedUser();
  const isOwner = hasRole(authUser, "OWNER") || hasRole(authUser, "ADMIN");

  // With a live database, owner pages are for owners only. Without one
  // (local preview on sample data) there is nobody to sign in as, so the
  // preview stays open.
  if (isSupabaseConfigured()) {
    if (!authUser) redirect("/login?next=/owner/dashboard");
    if (!isOwner) redirect("/");
  }

  return (
    <OwnerShell
      ownerEmail={authUser?.email ?? null}
      isAuthorized={isOwner}
    >
      {children}
    </OwnerShell>
  );
}
