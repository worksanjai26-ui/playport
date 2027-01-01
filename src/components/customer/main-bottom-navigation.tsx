"use client";

import { useEffect, useState } from "react";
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
import { announceTabHome } from "@/lib/tab-home";
import { useUnreadTotal, type UnreadChat } from "@/lib/chat-marks";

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
    matchPrefixes: ["/explore", "/search", "/categories", "/venues", "/arenas"],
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
  unreadChats = [],
}: {
  unreadChats?: UnreadChat[];
}) {
  const pathname = usePathname();
  const unreadMessagesCount = useUnreadTotal(unreadChats);
  // Load every page's loading screen first, then the full pages. Asking for full pages straight away
  // skips the loading screens, and a tap before a page is ready would sit on the old page.
  const [loadFullPages, setLoadFullPages] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoadFullPages(true), 1000);
    return () => window.clearTimeout(timer);
  }, []);
  const activeIndex = MOBILE_NAV_TABS.findIndex((item) => isTabActive(pathname, item));

  return (
    <nav
      aria-label="Primary Mobile Navigation"
      className="bottom-nav frosted fixed inset-x-0 bottom-0 z-50 border-t border-black/5 pb-safe lg:hidden"
    >
      <div className="relative mx-auto grid h-[var(--bottom-nav-h)] max-w-xl grid-cols-5 items-stretch px-1 min-[360px]:px-2 sm:px-4">
        {/* One short line at the bottom that slides to whichever tab is selected. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-1 inset-y-1 min-[360px]:inset-x-2 sm:inset-x-4">
          <span
            className={`flex h-full w-1/5 items-end justify-center transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none ${
              activeIndex < 0 ? "opacity-0" : "opacity-100"
            }`}
            style={{ translate: `${Math.max(activeIndex, 0) * 100}% 0` }}
          >
            <span className="h-[3px] w-6 rounded-full bg-brand" />
          </span>
        </span>
        {MOBILE_NAV_TABS.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(pathname, item);

          return (
            <Link
              key={item.key}
              href={item.href}
              prefetch={loadFullPages ? true : null}
              transitionTypes={["swap"]}
              aria-current={active ? "page" : undefined}
              onClick={(e) => {
                // Every button opens its page fresh, from the top. On the page already? Go to its first
                // section and scroll up. (A Community search is an address of its own, so that one opens anew.)
                if (!active || window.location.pathname !== item.href) return;
                if (item.key === "community" && new URLSearchParams(window.location.search).has("q")) return;
                e.preventDefault();
                announceTabHome();
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors min-[360px]:text-[11px] ${
                active
                  ? "text-brand"
                  : "text-zinc-600"
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon
                  className={`h-5 w-5 transition-transform duration-200 ${
                    active ? "scale-105 fill-brand/20" : ""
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
