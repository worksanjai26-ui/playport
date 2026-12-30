import { BrandLogo } from "@/components/common/brand-logo";
import { OwnerSidebar, OwnerTabBar, OwnerTitle } from "@/components/owner/owner-nav";

export function OwnerShell({
  children,
  ownerEmail,
  ownerName,
}: {
  children: React.ReactNode;
  ownerEmail: string | null;
  ownerName?: string | null;
}) {
  const name = ownerName || "Arena owner";
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-white lg:flex">
        <div className="p-5">
          <BrandLogo href="/owner/dashboard" subtitle="Owner Studio" />
        </div>
        <OwnerSidebar name={name} email={ownerEmail} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 frosted z-40">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-6">
            <span className="lg:hidden">
              <BrandLogo href="/owner/dashboard" compact />
            </span>
            <OwnerTitle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-4 sm:px-6 lg:pb-8 lg:pt-6">{children}</main>
      </div>
      <OwnerTabBar name={name} email={ownerEmail} />
    </div>
  );
}
