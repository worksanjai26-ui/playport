"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Users,
  MessageCircle,
  User,
} from "lucide-react";
import { CountBadge } from "@/components/ui/count-badge";

export interface BottomNavItem {
  key: string;
  label: string;
  href: string;
  matchPrefixes: string[];
  icon: typeof Home;
}

/**
 * Centralized 5-tab navigation configuration so labels (e.g. Community)
 * can be updated in one place without rewriting route or tab logic.
 */
export const MOBILE_NAV_TABS: BottomNavItem[] = [
  {
    key: "home",
    label: "Home",
    href: "/",
    matchPrefixes: ["/"],
    icon: Home,
  },
  {
    key: "explore",
    label: "Explore",
    href: "/explore",
    matchPrefixes: ["/explore", "/search", "/categories", "/venues"],
    icon: Compass,
  },
  {
    key: "community",
    label: "Community",
    href: "/community",
    matchPrefixes: ["/community"],
    icon: Users,
  },
  {
    key: "messages",
    label: "Messages",
    href: "/messages",
    matchPrefixes: ["/messages"],
    icon: MessageCircle,
  },
  {
    key: "profile",
    label: "Profile",
    href: "/profile",
    matchPrefixes: ["/profile", "/bookings"],
    icon: User,
  },
];

function isTabActive(pathname: string, item: BottomNavItem): boolean {
  if (item.href === "/") {
    return pathname === "/";
  }
  return item.matchPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function MainBottomNavigation({
  unreadMessagesCount = 0,
}: {
  unreadMessagesCount?: number;
}) {
  const pathname = usePathname();
  // Full-screen pages with their own back button.
  if (pathname === "/settings") return null;
  const activeIndex = MOBILE_NAV_TABS.findIndex((item) => isTabActive(pathname, item));

  return (
    <nav
      aria-label="Primary Mobile Navigation"
      className="bottom-nav fixed inset-x-0 bottom-0 z-50 border-t border-black/10 bg-white/95 backdrop-blur-md shadow-[0_-1px_1px_rgba(9,9,11,0.04),0_-4px_8px_-4px_rgba(9,9,11,0.06),0_-12px_28px_-12px_rgba(9,9,11,0.12)] pb-safe lg:hidden"
    >
      <div className="relative mx-auto grid h-[var(--bottom-nav-h)] max-w-xl grid-cols-5 items-stretch px-1 min-[360px]:px-2 sm:px-4">
        {/* One orange marker that slides to whichever tab is selected. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-1 top-0 min-[360px]:inset-x-2 sm:inset-x-4">
          <span
            className={`flex w-1/5 justify-center transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.3,1.3,0.5,1)] motion-reduce:transition-none ${
              activeIndex < 0 ? "opacity-0" : "opacity-100"
            }`}
            style={{ translate: `${Math.max(activeIndex, 0) * 100}% 0` }}
          >
            <span className="h-[3px] w-8 rounded-b-full bg-brand" />
          </span>
        </span>
        {MOBILE_NAV_TABS.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(pathname, item);

          return (
            <Link
              key={item.key}
              href={item.href}
              prefetch
              aria-current={active ? "page" : undefined}
              onClick={(e) => {
                // Tapping the tab you're already on takes you back to the top.
                if (!active || window.location.pathname !== item.href) return;
                e.preventDefault();
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold transition-colors min-[360px]:text-[10px] min-[400px]:tracking-wide active:scale-95 ${
                active
                  ? "text-brand"
                  : "text-black/55"
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className={`h-5 w-5 transition-transform duration-200 ${
                    active ? "scale-105" : ""
                  }`}
                  strokeWidth={active ? 2.25 : 1.75}
                />
                {item.key === "messages" && (
                  <CountBadge
                    count={unreadMessagesCount}
                    className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-extrabold text-white ring-2 ring-white tabular-nums"
                  />
                )}
              </span>

              <span className="leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
