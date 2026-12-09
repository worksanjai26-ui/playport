import { CustomerNavbar } from "@/components/customer/customer-navbar";
import { CustomerFooter } from "@/components/customer/customer-footer";
import { getAuthenticatedUser } from "@/services/auth.service";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authUser = await getAuthenticatedUser();

  return (
    <div className="flex min-h-screen flex-col">
      <CustomerNavbar
        userEmail={authUser?.email ?? null}
        userName={authUser?.fullName ?? null}
        roles={authUser?.roles ?? []}
      />
      <main className="flex-1">{children}</main>
      <CustomerFooter />
    </div>
  );
}
