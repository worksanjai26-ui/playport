import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  Tag,
  Clock,
  CalendarCheck,
  Wallet,
  ArrowLeft,
} from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import { Badge } from "@/components/ui/badge";

const OWNER_NAV = [
  { href: "/owner/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/owner/venues", label: "Businesses & Venues", icon: Building2 },
  { href: "/owner/pricing", label: "Pricing Rules", icon: Tag },
  { href: "/owner/availability", label: "Availability & Hours", icon: Clock },
  { href: "/owner/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/owner/earnings", label: "Earnings & Reports", icon: Wallet },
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
        <nav className="flex-1 space-y-1 p-3">
          {OWNER_NAV.map((item) => {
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
                Owner Studio
              </span>
              <Badge
                variant={isAuthorized ? "success" : "warning"}
                className="max-w-full truncate" title={ownerEmail ?? undefined}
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
          {/* Phones: every section in one swipeable row (desktop has the sidebar). */}
          <nav
            className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden"
            aria-label="Sections"
          >
            {OWNER_NAV.map((item) => (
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
