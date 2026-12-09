import { OwnerShell } from "@/components/owner/owner-shell";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthenticatedUser();
  const isOwner = hasRole(authUser, "OWNER") || hasRole(authUser, "ADMIN");

  return (
    <OwnerShell
      ownerEmail={authUser?.email ?? null}
      isAuthorized={isOwner}
    >
      {children}
    </OwnerShell>
  );
}
