import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import {
  ShellMobileNav,
  ShellSidebarNav,
  type ShellNavItem,
} from "@/components/common/shell-nav";
import { Badge } from "@/components/ui/badge";

const OWNER_NAV: ShellNavItem[] = [
  { href: "/owner/dashboard", label: "Overview", icon: "overview" },
  { href: "/owner/venues", label: "Businesses & Venues", icon: "venues" },
  { href: "/owner/pricing", label: "Pricing Rules", icon: "pricing" },
  { href: "/owner/availability", label: "Availability & Hours", icon: "availability" },
  { href: "/owner/bookings", label: "Bookings", icon: "bookings" },
  { href: "/owner/earnings", label: "Earnings & Reports", icon: "earnings" },
];

export function OwnerShell({
  children,
  ownerEmail,
  isAuthorized,
}: {
  children: React.ReactNode;
  ownerEmail: string | null;
  isAuthorized: boolean;
}) {
  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800 bg-[#09090B] text-zinc-300 lg:flex">
        <div className="p-5 border-b border-zinc-800">
          <BrandLogo href="/owner/dashboard" dark subtitle="Partner Studio" />
        </div>
        <ShellSidebarNav items={OWNER_NAV} />
        <div className="border-t border-zinc-800 p-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Customer App
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-black/10 bg-white">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-display text-lg font-extrabold uppercase tracking-tight text-black sm:text-xl">
                Owner Studio
              </span>
              <Badge
                variant={isAuthorized ? "success" : "warning"}
                className="max-w-full truncate"
                title={ownerEmail ?? undefined}
              >
                {isAuthorized ? "Verified owner" : "Owner sign-in needed"}
              </Badge>
            </div>
            <Link
              href="/"
              className="shrink-0 text-xs font-bold text-zinc-700 hover:text-black lg:hidden"
            >
              Customer app
            </Link>
          </div>
          <ShellMobileNav items={OWNER_NAV} />
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
