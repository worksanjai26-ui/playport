import { redirect } from "next/navigation";
import { OwnerShell } from "@/components/owner/owner-shell";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthenticatedUser();
  const isOwner = hasRole(authUser, "OWNER") || hasRole(authUser, "ADMIN");

  if (!authUser) {
    redirect("/login?portal=owner");
  }
  if (!isOwner) {
    redirect("/");
  }

  return (
    <OwnerShell
      ownerEmail={authUser.email}
      ownerName={authUser.fullName}
      isAuthorized={isOwner}
    >
      {children}
    </OwnerShell>
  );
}
