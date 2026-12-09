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
    <div className="min-h-screen flex bg-[#FAFAFA]">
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
                <Icon className="h-4 w-4 text-[#FF5500]" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-zinc-800 p-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-[#FF5500]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Customer App
          </Link>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-display text-xl font-extrabold uppercase tracking-tight text-[#09090B]">
              Platform Admin Console
            </span>
            <Badge variant={isAdmin ? "success" : "danger"}>
              {isAdmin
                ? `ADMIN Verified (${adminEmail})`
                : "Restricted — Requires ADMIN Role"}
            </Badge>
          </div>
          <div className="flex items-center gap-3 lg:hidden">
            <Link href="/admin/venues" className="text-xs font-bold text-[#FF5500]">
              Venues
            </Link>
            <Link href="/" className="text-xs font-bold text-zinc-700">
              Customer
            </Link>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
