"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  ChevronRight,
  Clock,
  Home,
  LogOut,
  Megaphone,
  Menu,
  Tag,
  Wallet,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";

type Item = { href: string; label: string; icon: typeof Home; hint?: string };

const TABS: Item[] = [
  { href: "/owner/dashboard", label: "Home", icon: Home },
  { href: "/owner/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/owner/venues", label: "Venues", icon: Building2 },
  { href: "/owner/posts", label: "Posts", icon: Megaphone },
];

const MORE: Item[] = [
  { href: "/owner/availability", label: "Opening hours", icon: Clock, hint: "When players can book you" },
  { href: "/owner/pricing", label: "Prices", icon: Tag, hint: "What each slot costs" },
  { href: "/owner/earnings", label: "Earnings", icon: Wallet, hint: "Money from your bookings" },
];

const ALL = [...TABS, ...MORE];

const isOn = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

/** The current section's name, for the top bar. */
export function OwnerTitle() {
  const pathname = usePathname();
  const item = ALL.find((i) => isOn(pathname, i.href));
  return (
    <h1 className="truncate text-lg font-bold text-black">{item?.label === "Home" ? "Owner Studio" : item?.label ?? "Owner Studio"}</h1>
  );
}

function SignOutButton({ className }: { className: string }) {
  return (
    <form action="/api/auth/logout" method="post">
      <button type="submit" className={className}>
        <LogOut className="h-5 w-5 text-brand" />
        <span>Sign out</span>
      </button>
    </form>
  );
}

/** Laptop and larger: a white side menu with every section. */
export function OwnerSidebar({ name, email }: { name: string; email: string | null }) {
  const pathname = usePathname();
  return (
    <>
      <nav className="flex-1 space-y-1 p-3" aria-label="Owner sections">
        {ALL.map((item) => {
          const Icon = item.icon;
          const active = isOn(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                active ? "bg-brand text-white" : "text-black hover:bg-brand-tint"
              }`}
            >
              <Icon className={`h-5 w-5 shrink-0 ${active ? "text-white" : "text-brand"}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="space-y-2 border-t border-black/10 p-4">
        <div className="text-xs text-zinc-600">
          <p className="truncate font-bold text-black">{name}</p>
          {email && <p className="truncate">{email}</p>}
        </div>
        <SignOutButton className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-black hover:bg-brand-tint cursor-pointer" />
      </div>
    </>
  );
}

/** Phones and tablets: four tabs plus More, like the player app. */
export function OwnerTabBar({ name, email }: { name: string; email: string | null }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = MORE.some((i) => isOn(pathname, i.href));

  const tab = (active: boolean) =>
    `relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold tracking-wide active:scale-95 ${
      active ? "text-black" : "text-black/55"
    }`;
  const bar = (active: boolean) => (
    <span
      aria-hidden="true"
      className={`absolute top-0 h-[3px] w-7 rounded-b-full ${active ? "bg-brand" : "bg-transparent"}`}
    />
  );

  return (
    <>
      <nav
        aria-label="Owner sections"
        className="bottom-nav fixed inset-x-0 bottom-0 z-50 border-t border-black/10 bg-white/95 pb-safe shadow-[0_-1px_1px_rgba(9,9,11,0.04),0_-4px_8px_-4px_rgba(9,9,11,0.06),0_-12px_28px_-12px_rgba(9,9,11,0.12)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid h-[var(--bottom-nav-h)] max-w-xl grid-cols-5 items-stretch px-2 sm:px-4">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = isOn(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} prefetch aria-current={active ? "page" : undefined} className={tab(active)}>
                {bar(active)}
                <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="leading-none">{item.label}</span>
              </Link>
            );
          })}
          <button type="button" onClick={() => setMoreOpen(true)} className={`${tab(moreActive)} cursor-pointer`} aria-haspopup="dialog">
            {bar(moreActive)}
            <Menu className="h-5 w-5" strokeWidth={moreActive ? 2.25 : 1.75} />
            <span className="leading-none">More</span>
          </button>
        </div>
      </nav>

      <BottomSheet open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
        <div className="mb-3 rounded-xl bg-zinc-50 px-3 py-2.5 text-xs text-zinc-600">
          <p className="truncate text-sm font-bold text-black">{name}</p>
          {email && <p className="truncate">{email}</p>}
        </div>
        <ul className="-mx-2">
          {MORE.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className="flex min-h-14 items-center gap-3 rounded-xl px-2 hover:bg-brand-tint"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-black">{item.label}</span>
                    <span className="block truncate text-xs text-zinc-600">{item.hint}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-zinc-400" />
                </Link>
              </li>
            );
          })}
          <li className="mt-1 border-t border-black/10 pt-1">
            <SignOutButton className="flex min-h-14 w-full items-center gap-3 rounded-xl px-4 text-sm font-semibold text-black hover:bg-brand-tint cursor-pointer" />
          </li>
        </ul>
      </BottomSheet>
    </>
  );
}
