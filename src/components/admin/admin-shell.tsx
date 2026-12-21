import { LogOut } from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import {
  ShellMobileNav,
  ShellSidebarNav,
  type ShellNavItem,
} from "@/components/common/shell-nav";
import { Badge } from "@/components/ui/badge";

const ADMIN_NAV: ShellNavItem[] = [
  { href: "/admin/dashboard", label: "Platform Overview", icon: "adminOverview" },
  { href: "/admin/users", label: "User Management", icon: "users" },
  { href: "/admin/owners", label: "Owner Verification", icon: "owners" },
  { href: "/admin/venues", label: "Venue Approvals", icon: "venueApprovals" },
  { href: "/admin/bookings", label: "All Bookings", icon: "bookings" },
  { href: "/admin/payments", label: "Payments & Commission", icon: "payments" },
  { href: "/admin/reports", label: "Reports & Audit Logs", icon: "reports" },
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
      <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800 bg-[#09090B] text-zinc-300 lg:flex">
        <div className="p-5 border-b border-zinc-800">
          <BrandLogo href="/admin/dashboard" dark subtitle="Admin Governance" />
        </div>
        <ShellSidebarNav items={ADMIN_NAV} />
        <div className="border-t border-zinc-800 p-4 space-y-2.5">
          {adminEmail && (
            <p className="truncate text-[11px] font-semibold text-zinc-400">
              {adminEmail}
            </p>
          )}
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-rose-500/50 hover:text-rose-400 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="border-b border-black/10 bg-white">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-display text-lg font-extrabold uppercase tracking-tight text-black sm:text-xl">
                Platform Admin Console
              </span>
              <Badge
                variant={isAdmin ? "success" : "danger"}
                className="max-w-full truncate"
                title={adminEmail ?? undefined}
              >
                {isAdmin ? "Admin" : "Admin role needed"}
              </Badge>
            </div>
            <form action="/api/auth/logout" method="post" className="lg:hidden">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/15 px-3 py-1.5 text-xs font-bold text-black hover:bg-zinc-100 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 text-brand" /> Sign out
              </button>
            </form>
          </div>
          <ShellMobileNav items={ADMIN_NAV} />
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
