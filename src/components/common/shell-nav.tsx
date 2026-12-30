"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  Clock,
  CreditCard,
  FileBarChart,
  LayoutDashboard,
  MapPinned,
  Megaphone,
  ShieldCheck,
  Tag,
  Users,
  Wallet,
} from "lucide-react";

export type ShellIconKey =
  | "overview"
  | "venues"
  | "posts"
  | "pricing"
  | "availability"
  | "bookings"
  | "earnings"
  | "users"
  | "owners"
  | "payments"
  | "reports"
  | "adminOverview"
  | "venueApprovals";

export interface ShellNavItem {
  href: string;
  label: string;
  icon: ShellIconKey;
}

const ICONS: Record<ShellIconKey, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  venues: Building2,
  posts: Megaphone,
  pricing: Tag,
  availability: Clock,
  bookings: CalendarCheck,
  earnings: Wallet,
  users: Users,
  owners: Building2,
  payments: CreditCard,
  reports: FileBarChart,
  adminOverview: ShieldCheck,
  venueApprovals: MapPinned,
};

export function ShellSidebarNav({ items }: { items: ShellNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-1 p-3" aria-label="Dashboard sections">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
              active
                ? "bg-brand-tint text-brand"
                : "text-zinc-700 hover:bg-zinc-100 hover:text-black"
            }`}
          >
            <Icon className={`h-4 w-4 shrink-0 ${active ? "" : "text-zinc-500"}`} />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function ShellMobileNav({ items }: { items: ShellNavItem[] }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // Bring the current section's tab into view, so you can always see where you are.
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && tab) nav.scrollLeft = tab.offsetLeft - nav.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-3 lg:hidden"
      aria-label="Sections"
    >
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              active
                ? "border-brand bg-brand text-white"
                : "border-black/10 text-black hover:bg-zinc-100"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
