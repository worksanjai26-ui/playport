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

  return (
    <nav
      aria-label="Primary Mobile Navigation"
      className="bottom-nav fixed inset-x-0 bottom-0 z-50 border-t border-black/10 bg-white/95 backdrop-blur-md shadow-[0_-8px_24px_-12px_rgba(9,9,11,0.14)] pb-safe lg:hidden"
    >
      <div className="mx-auto grid h-16 sm:h-[68px] max-w-xl grid-cols-5 items-stretch px-2 sm:px-4">
        {MOBILE_NAV_TABS.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(pathname, item);
          const showBadge = item.key === "messages" && unreadMessagesCount > 0;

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
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold tracking-wide transition-colors active:scale-95 ${
                active
                  ? "text-black"
                  : "text-black/55"
              }`}
            >
              {/* Top active indicator hairline */}
              <span
                aria-hidden="true"
                className={`absolute top-0 h-[3px] w-7 rounded-b-full transition-opacity duration-200 ${
                  active ? "bg-brand opacity-100" : "opacity-0"
                }`}
              />

              <span className="relative flex items-center justify-center">
                <Icon
                  className={`h-5 w-5 transition-transform duration-200 ${
                    active ? "scale-105" : ""
                  }`}
                  strokeWidth={active ? 2.25 : 1.75}
                />
                {showBadge && (
                  <span className="absolute -top-1.5 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-extrabold text-white ring-2 ring-white tabular-nums">
                    {unreadMessagesCount > 9 ? "9+" : unreadMessagesCount}
                  </span>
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
