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
    <div className="flex min-h-screen bg-zinc-50">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-black/10 bg-white lg:flex">
        <div className="border-b border-black/10 p-5">
          <BrandLogo href="/owner/dashboard" subtitle="Owner Studio" />
        </div>
        <OwnerSidebar name={name} email={ownerEmail} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-black/10 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-6">
            <span className="lg:hidden">
              <BrandLogo href="/owner/dashboard" compact />
            </span>
            <OwnerTitle />
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-4 sm:px-6 lg:pb-8 lg:pt-6">{children}</main>
      </div>
      <OwnerTabBar name={name} email={ownerEmail} />
    </div>
  );
}
