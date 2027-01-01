"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Wallet,
  Bookmark,
  CalendarCheck,
  TicketPercent,
  Info,
  Search,
  User,
  MoreHorizontal,
  Settings,
  LogOut,
  LogIn,
} from "lucide-react";
import { BackButton } from "@/components/common/back-button";
import { BrandLogo } from "@/components/common/brand-logo";
import { MOBILE_NAV_TABS } from "@/components/customer/main-bottom-navigation";
import { Button } from "@/components/ui/button";
import { ExpandMenu, anchorOf, menuRowClass, type MenuAnchor } from "@/components/ui/expand-menu";
import { ThemeSwitchRow } from "@/components/ui/theme-toggle";
import { CountBadge } from "@/components/ui/count-badge";
import { seeAllTitle } from "@/lib/see-all";
import { announceTabHome } from "@/lib/tab-home";
import { useUnreadTotal, type UnreadChat } from "@/lib/chat-marks";

interface CustomerNavbarProps {
  userEmail?: string | null;
  userName?: string | null;
  roles?: string[];
  unreadChats?: UnreadChat[];
  isDemo?: boolean;
}

interface DetailPage {
  prefix: string;
  fallback: string;
  title: string;
  /** No bar and no name on phones: just the back button, floating over the page. */
  floating?: boolean;
  /** Opened from a card, not from the menu: on laptops too it slides in over the page it came from. */
  opened?: boolean;
}

/** Pages opened from another page. Phones show Back and the page's name, like any app. */
const DETAIL_PAGES: DetailPage[] = [
  { opened: true, prefix: "/venues/", fallback: "/explore", title: "", floating: true },
  { opened: true, prefix: "/arenas/", fallback: "/explore", title: "" },
  { opened: true, prefix: "/updates/", fallback: "/", title: "Update" },
  { opened: true, prefix: "/community/games/", fallback: "/community", title: "Game" },
  { opened: true, prefix: "/community/users/", fallback: "/community", title: "" },
  { prefix: "/settings/blocked", fallback: "/settings", title: "Blocked accounts" },
  { prefix: "/settings", fallback: "/profile", title: "Settings" },
  { prefix: "/wallet", fallback: "/", title: "Wallet" },
  { prefix: "/bookings", fallback: "/profile", title: "My bookings" },
  { prefix: "/categories", fallback: "/explore", title: "All sports" },
  { prefix: "/about", fallback: "/", title: "About us" },
];

/** Same-page hash links (e.g. /profile#saved while on /profile) don't fire hashchange on their own. */
const pokeHash = () => window.setTimeout(() => window.dispatchEvent(new Event("hashchange")), 60);

const drawerItem = menuRowClass;

export function CustomerNavbar({
  userEmail,
  userName,
  roles = [],
  unreadChats = [],
  isDemo = false,
}: CustomerNavbarProps) {
  const pathname = usePathname();
  const unreadMessagesCount = useUnreadTotal(unreadChats);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);
  // Close the menu as soon as the page changes.
  const [openedOnPath, setOpenedOnPath] = useState(pathname);
  if (openedOnPath !== pathname) {
    setOpenedOnPath(pathname);
    setMenuAnchor(null);
  }

  const headerRef = useRef<HTMLElement>(null);
  const detail = DETAIL_PAGES.find((p) => pathname.startsWith(p.prefix));
  const detailTitle = !detail ? "" : detail.prefix === "/arenas/" ? seeAllTitle(pathname.split("/")[2] ?? "") : detail.title || `@${decodeURIComponent(pathname.split("/")[3] ?? "")}`;

  // The bar never leaves. Once the page moves under it, a hairline shows.
  useEffect(() => {
    const root = document.documentElement;
    const el = headerRef.current;
    const ro = el ? new ResizeObserver(() => root.style.setProperty("--header-h", `${el.offsetHeight}px`)) : null;
    if (el && ro) ro.observe(el);
    const onScroll = () => {
      root.toggleAttribute("data-scrolled", window.scrollY > 6);
      // A page's own bar (Sort) has come to rest under this one: the glass grows to hold both.
      const bar = document.querySelector<HTMLElement>(".sticky-under-header");
      const joined = Boolean(el && bar && window.scrollY > 6 && bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1);
      if (joined && bar) root.style.setProperty("--joined-bar-h", `${bar.offsetHeight}px`);
      root.toggleAttribute("data-bar-joined", joined);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      ro?.disconnect();
    };
  }, [pathname]);

  /** The page you're already on: its button takes you back up to the top, like the phone's tabs do. */
  function toTopIfHere(e: React.MouseEvent) {
    const link = (e.target as Element).closest?.("a");
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || link.pathname !== window.location.pathname || link.hash) return;
    // A Community search is an address of its own, so that one opens anew.
    if (link.pathname === "/community" && new URLSearchParams(window.location.search).has("q")) return;
    e.preventDefault();
    closeMenu();
    announceTabHome();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
  }

  return (
    <>
    {/* The glass behind this bar and Sort together. On its own, because inside the header it could not blur the page. */}
    <div aria-hidden className="joined-glass" />
    <header ref={headerRef} onClickCapture={toTopIfHere} data-floating={detail?.floating ? "" : undefined} data-opened={detail?.opened ? "" : undefined} className="site-header sticky top-0 z-40 pt-[env(safe-area-inset-top,0px)]">
      {/* Row 1: Primary Brand, Desktop 5-Section Navigation & Portals */}
      <div className="relative mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-10">
          <div className="flex items-center gap-2.5">
            {detail && (
              <span className="lg:hidden">
                <BackButton fallback={detail.fallback} />
              </span>
            )}
            <span className={detail ? "hidden lg:block" : undefined}>
              <BrandLogo href="/" />
            </span>
          </div>
          {detail && !detail.floating && (
            <p aria-hidden className="pointer-events-none absolute inset-x-16 truncate text-center text-[17px] font-bold text-black lg:hidden">
              {detailTitle}
            </p>
          )}
          <nav className="hidden shrink-0 items-center gap-7 text-[13px] font-normal lg:flex xl:gap-8">
            {MOBILE_NAV_TABS.filter((tab) => tab.key !== "profile").map((tab) => {
              const active =
                tab.href === "/"
                  ? pathname === "/"
                  : tab.matchPrefixes.some(
                      (p) => pathname === p || pathname.startsWith(`${p}/`)
                    );
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  className={`relative inline-flex h-14 items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active
                      ? "font-semibold text-black"
                      : "text-zinc-600 hover:text-black"
                  }`}
                >
                  {tab.label}
                  {tab.key === "messages" && (
                    <CountBadge
                      count={unreadMessagesCount}
                      max={99}
                      className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white tabular-nums"
                    />
                  )}
                </Link>
              );
            })}
            <Link
              href="/bookings"
              className={`inline-flex h-14 items-center whitespace-nowrap transition-colors ${
                pathname.startsWith("/bookings")
                  ? "font-semibold text-black"
                  : "text-zinc-600 hover:text-black"
              }`}
            >
              My bookings
            </Link>
            <Link
              href="/about"
              className={`inline-flex h-14 items-center whitespace-nowrap transition-colors ${pathname === "/about" ? "font-semibold text-black" : "text-zinc-600 hover:text-black"}`}
            >
              About
            </Link>
          </nav>
        </div>

        {/* Right Portals & Auth (Desktop) */}
        <div className="hidden items-center gap-2.5 lg:flex shrink-0">
          <Link
            href="/search"
            aria-label="Search arenas"
            title="Search"
            className="flex h-11 w-11 items-center justify-center rounded-full text-zinc-800 hover:bg-zinc-100"
          >
            <Search className="h-5 w-5" strokeWidth={1.85} />
          </Link>
          <Link
            href="/wallet"
            aria-label="Wallet"
            title="Wallet"
            className={`flex h-11 w-11 items-center justify-center rounded-full hover:bg-zinc-100 ${pathname === "/wallet" ? "text-brand" : "text-zinc-800"}`}
          >
            <Wallet className="h-5 w-5" strokeWidth={1.85} />
          </Link>
          {userEmail && (
            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className={`flex h-11 w-11 items-center justify-center rounded-full hover:bg-zinc-100 ${pathname === "/settings" ? "text-brand" : "text-zinc-800"}`}
            >
              <Settings className="h-5 w-5" strokeWidth={1.85} />
            </Link>
          )}

          {userEmail ? (
            <div className="flex items-center gap-2">
              <Link href="/profile">
                {/* Small laptops show just the icon, so the menu never runs into the logo. */}
                <Button
                  variant="outline"
                  size="sm"
                  className="whitespace-nowrap px-3 xl:px-3.5"
                  aria-label={`Your profile: ${userName ?? userEmail.split("@")[0]}`}
                  title={userName ?? userEmail}
                >
                  <User className="h-4 w-4" strokeWidth={1.75} />
                  <span className="hidden max-w-40 truncate xl:inline">{userName ?? userEmail.split("@")[0]}</span>
                  {roles.includes("ADMIN") && <span className="hidden xl:inline"> (Admin)</span>}
                </Button>
              </Link>
              <form action="/api/auth/logout" method="post">
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="whitespace-nowrap px-3 text-xs font-semibold text-zinc-700 hover:text-red-700"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Sign out
                </Button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="whitespace-nowrap px-3 text-sm">
                  Log in
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="default" size="sm" className="whitespace-nowrap px-4 text-sm">
                  Sign up
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Phones and tablets: a small group of round buttons (the five main places are in the tab bar). */}
        {!detail && (
          <div className="flex shrink-0 items-center rounded-full border border-black/5 bg-white/80 shadow-sm backdrop-blur-xl lg:hidden">
            <Link href="/wallet" aria-label="Wallet" className="flex h-11 w-11 items-center justify-center rounded-full text-black">
              <Wallet className="h-5 w-5" strokeWidth={2} />
            </Link>
            <button
              type="button"
              onClick={(e) => {
                // Over the whole group of buttons, edge to edge.
                setMenuAnchor(anchorOf(e.currentTarget.parentElement ?? e.currentTarget));
              }}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-black"
              aria-label="More options"
              aria-haspopup="dialog"
              aria-expanded={menuAnchor !== null}
            >
              <MoreHorizontal className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
        )}
      </div>

      <ExpandMenu anchor={menuAnchor} onClose={closeMenu} label="More options">
        <nav
          aria-label="More"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) closeMenu();
          }}
        >
          <ul>
            <li>
              <Link href="/bookings" className={drawerItem}>
                <CalendarCheck className="h-5 w-5 text-zinc-500" strokeWidth={1.75} /> My bookings
              </Link>
            </li>
            <li>
              <Link href="/profile#saved" className={drawerItem} onClick={pokeHash}>
                <Bookmark className="h-5 w-5 text-zinc-500" strokeWidth={1.75} /> Saved
              </Link>
            </li>
            <li>
              <Link href="/#offers" className={drawerItem}>
                <TicketPercent className="h-5 w-5 text-zinc-500" strokeWidth={1.75} /> Offers
              </Link>
            </li>
            <li>
              <Link href="/settings" className={drawerItem}>
                <Settings className="h-5 w-5 text-zinc-500" strokeWidth={1.75} /> Settings
              </Link>
            </li>
            <li>
              <Link href="/about" className={drawerItem}>
                <Info className="h-5 w-5 text-zinc-500" strokeWidth={1.75} /> About us
              </Link>
            </li>
            <li>
              <ThemeSwitchRow menuItem />
            </li>
            <li className="mx-3 my-1 border-t border-black/5" aria-hidden />
            <li>
              {userEmail && !isDemo ? (
                <form action="/api/auth/logout" method="post">
                  <button type="submit" className={`${drawerItem} text-red-700`}>
                    <LogOut className="h-5 w-5" strokeWidth={1.75} /> Log out
                  </button>
                </form>
              ) : (
                <Link href="/login" className={drawerItem}>
                  <LogIn className="h-5 w-5 text-zinc-500" strokeWidth={1.75} /> Log in or sign up
                </Link>
              )}
            </li>
          </ul>
        </nav>
      </ExpandMenu>
    </header>
    {/* Laptops: Back has one spot on every page, under the logo, and stays there while the page scrolls.
        Narrow pages leave room at the side; wide ones make it with `beside-back`. */}
    {detail && (
      <div className="sticky top-(--header-h,56px) z-[42] mx-auto hidden h-0 w-full max-w-7xl px-6 lg:block">
        <div className="page-back w-11 pt-4">
          <BackButton fallback={detail.fallback} />
        </div>
      </div>
    )}
    </>
  );
}
