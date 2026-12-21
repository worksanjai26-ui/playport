import Link from "next/link";
import { ArrowLeft, LogOut } from "lucide-react";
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
        <div className="border-t border-zinc-800 p-4 space-y-3">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Customer App
          </Link>
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="flex w-full items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-rose-400 cursor-pointer"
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
            <Link
              href="/"
              className="shrink-0 text-xs font-bold text-zinc-700 hover:text-black lg:hidden"
            >
              Customer app
            </Link>
          </div>
          <ShellMobileNav items={ADMIN_NAV} />
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
