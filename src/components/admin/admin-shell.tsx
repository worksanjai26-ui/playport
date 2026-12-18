import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Building2,
  MapPinned,
  CalendarCheck,
  CreditCard,
  FileBarChart,
  ArrowLeft,
} from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import { Badge } from "@/components/ui/badge";

const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Platform Overview", icon: ShieldCheck },
  { href: "/admin/users", label: "User Management", icon: Users },
  { href: "/admin/owners", label: "Owner Verification", icon: Building2 },
  { href: "/admin/venues", label: "Venue Approvals", icon: MapPinned },
  { href: "/admin/bookings", label: "All Bookings", icon: CalendarCheck },
  { href: "/admin/payments", label: "Payments & Commission", icon: CreditCard },
  { href: "/admin/reports", label: "Reports & Audit Logs", icon: FileBarChart },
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
        <nav className="flex-1 space-y-1 p-3">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors"
              >
                <Icon className="h-4 w-4 text-brand" />
                {item.label}
              </Link>
            );
          })}
        </nav>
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
                Platform Admin Console
              </span>
              <Badge
                variant={isAdmin ? "success" : "danger"}
                className="max-w-full truncate" title={adminEmail ?? undefined}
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
          {/* Phones: every section in one swipeable row (desktop has the sidebar). */}
          <nav
            className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden"
            aria-label="Sections"
          >
            {ADMIN_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-full border border-black/10 px-3 py-1.5 text-xs font-semibold text-black hover:bg-zinc-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
