import { LogOut } from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import {
  ShellMobileNav,
  ShellSidebarNav,
  type ShellNavItem,
} from "@/components/common/shell-nav";
import { Badge } from "@/components/ui/badge";

const ADMIN_NAV: ShellNavItem[] = [
  { href: "/admin/dashboard", label: "Overview", icon: "adminOverview" },
  { href: "/admin/users", label: "Users", icon: "users" },
  { href: "/admin/owners", label: "Owners", icon: "owners" },
  { href: "/admin/venues", label: "Venue approvals", icon: "venueApprovals" },
  { href: "/admin/bookings", label: "Bookings", icon: "bookings" },
  { href: "/admin/payments", label: "Payments", icon: "payments" },
  { href: "/admin/reports", label: "Reports", icon: "reports" },
];

export function AdminShell({
  children,
  adminEmail,
  isAdmin,
}: {
  children: React.ReactNode;
  adminEmail: string | null;
  isAdmin: boolean;
}) {
  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden w-64 shrink-0 flex-col bg-white text-black lg:flex">
        <div className="p-5">
          <BrandLogo href="/admin/dashboard" subtitle="Admin Console" />
        </div>
        <ShellSidebarNav items={ADMIN_NAV} />
        <div className="border-t border-black/10 p-4 space-y-3">
          {adminEmail && (
            <p className="truncate text-[11px] font-semibold text-zinc-600">
              {adminEmail}
            </p>
          )}
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="flex w-full items-center gap-2 min-h-11 rounded-full border border-black/10 px-3 text-sm font-semibold text-black hover:bg-zinc-100 cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-zinc-500" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="frosted sticky top-0 z-40">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xl font-bold tracking-[-0.03em] text-black">
                Admin console
              </span>
              <Badge
                variant={isAdmin ? "success" : "danger"}
                className="max-w-full truncate"
                title={adminEmail ?? undefined}
              >
                {isAdmin ? "Admin" : "Admin role needed"}
              </Badge>
            </div>
            <form action="/api/auth/logout" method="post" className="shrink-0 lg:hidden">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-black/15 px-3 py-1.5 text-xs font-bold text-black hover:bg-zinc-100 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 text-zinc-500" /> Sign out
              </button>
            </form>
          </div>
          <ShellMobileNav items={ADMIN_NAV} />
        </header>
        <main className="flex-1 px-4 pt-4 pb-10 sm:px-6 lg:px-8 lg:pt-6">{children}</main>
      </div>
    </div>
  );
}
