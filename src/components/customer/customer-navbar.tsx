"use client";

import { useEffect, useRef, useState } from "react";
import { Select } from "@/components/ui/select";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Wallet,
  Bookmark,
  CalendarCheck,
  TicketPercent,
  Info,
  MapPin,
  Search,
  Navigation,
  User,
  Menu,
  X,
  Settings,
  LogOut,
  LogIn,
} from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import { MOBILE_NAV_TABS } from "@/components/customer/main-bottom-navigation";
import { Button } from "@/components/ui/button";
import { ThemeSwitchRow } from "@/components/ui/theme-toggle";
import { CHENNAI_LOCALITIES, DISTANCE_OPTIONS_KM } from "@/lib/location/chennai";
import { CountBadge } from "@/components/ui/count-badge";

interface CustomerNavbarProps {
  userEmail?: string | null;
  userName?: string | null;
  roles?: string[];
  unreadMessagesCount?: number;
  isDemo?: boolean;
}

/** Same-page hash links (e.g. /profile#saved while on /profile) don't fire hashchange on their own. */
const pokeHash = () => window.setTimeout(() => window.dispatchEvent(new Event("hashchange")), 60);

const drawerItem =
  "flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3 text-sm font-semibold text-black hover:bg-zinc-100 cursor-pointer";

export function CustomerNavbar({
  userEmail,
  userName,
  roles = [],
  unreadMessagesCount = 0,
  isDemo = false,
}: CustomerNavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocality, setSelectedLocality] = useState("All Cities");
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [gpsStatus, setGpsStatus] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);
  // Close the drawer as soon as the page changes.
  const [openedOnPath, setOpenedOnPath] = useState(pathname);
  if (openedOnPath !== pathname) {
    setOpenedOnPath(pathname);
    setMobileOpen(false);
  }

  // Reset header visibility cleanly on every navigation so short pages never get stuck header-less
  useEffect(() => {
    document.documentElement.dataset.header = "shown";
  }, [pathname]);

  // Header slides away while scrolling down and returns on the first scroll up.
  const headerRef = useRef<HTMLElement>(null);
  const keepHeader = mobileOpen;
  useEffect(() => {
    const root = document.documentElement;
    const el = headerRef.current;
    const ro = el ? new ResizeObserver(() => root.style.setProperty("--header-h", `${el.offsetHeight}px`)) : null;
    if (el && ro) ro.observe(el);
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const dy = y - lastY;
        if (keepHeader || y < 80 || dy < -4) root.dataset.header = "shown";
        else if (dy > 6) root.dataset.header = "hidden";
        lastY = y;
        ticking = false;
      });
    };
    if (keepHeader) root.dataset.header = "shown";
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      ro?.disconnect();
    };
  }, [keepHeader]);

  // Header menu closes on outside tap or Escape.
  useEffect(() => {
    if (!mobileOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMobileOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (selectedLocality !== "All Cities") {
      params.set("locality", selectedLocality.split(",")[0].trim());
    }
    params.set("radiusKm", String(radiusKm));
    router.push(`/explore?${params.toString()}`);
  }

  function handleUseGps() {
    if (!navigator.geolocation) {
      setGpsStatus("GPS unavailable. Pick your area or city from the list.");
      return;
    }
    setGpsStatus("Detecting your location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsStatus("");
        const params = new URLSearchParams();
        params.set("lat", pos.coords.latitude.toFixed(5));
        params.set("lng", pos.coords.longitude.toFixed(5));
        params.set("radiusKm", String(radiusKm));
        params.set("sort", "nearest");
        router.push(`/explore?${params.toString()}`);
      },
      () => {
        setGpsStatus("Location is off. Pick your area or city from the list.");
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  }

  // Full-screen pages with their own back button.
  if (pathname === "/settings") return null;

  // Explore, Community and Messages have their own search, so the header's would be a second one.
  const showSearchRow = pathname === "/" || pathname === "/categories" || pathname.startsWith("/venues/");

  return (
    <header ref={headerRef} className="site-header sticky top-0 z-40 border-b border-black/10 bg-white">
      {/* Row 1: Primary Brand, Desktop 5-Section Navigation & Portals */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-5 xl:gap-7">
          <BrandLogo href="/" />
          <nav className="hidden shrink-0 items-center gap-5 text-sm font-semibold lg:flex xl:gap-6">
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
                  className={`relative inline-flex h-16 items-center gap-1.5 whitespace-nowrap border-b-2 pt-0.5 transition-colors ${
                    active
                      ? "border-brand text-black"
                      : "border-transparent text-zinc-600 hover:text-black"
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
              className={`inline-flex h-16 items-center whitespace-nowrap border-b-2 pt-0.5 transition-colors ${
                pathname.startsWith("/bookings")
                  ? "border-brand text-black"
                  : "border-transparent text-zinc-600 hover:text-black"
              }`}
            >
              My bookings
            </Link>
            <Link
              href="/about"
              className={`inline-flex h-16 items-center whitespace-nowrap border-b-2 pt-0.5 transition-colors ${pathname === "/about" ? "border-brand text-black" : "border-transparent text-zinc-600 hover:text-black"}`}
            >
              About
            </Link>
          </nav>
        </div>

        {/* Right Portals & Auth (Desktop) */}
        <div className="hidden items-center gap-2.5 lg:flex shrink-0">
          <Link
            href="/wallet"
            aria-label="Wallet"
            title="Wallet"
            className={`flex h-11 w-11 items-center justify-center rounded-xl hover:bg-zinc-100 ${pathname === "/wallet" ? "text-brand" : "text-zinc-800"}`}
          >
            <Wallet className="h-5 w-5" strokeWidth={1.85} />
          </Link>

          <span className="h-5 w-px bg-zinc-200 mx-1" aria-hidden="true" />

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

        {/* Phone & Tablet Menu (5 primary destinations live in the bottom nav bar) */}
        <div className="flex shrink-0 items-center gap-0.5 lg:hidden">
          <Link
            href="/search"
            aria-label="Search arenas"
            title="Search"
            className={`flex h-11 w-11 items-center justify-center rounded-xl hover:bg-zinc-100 ${pathname === "/search" ? "text-brand" : "text-zinc-800"}`}
          >
            <Search className="h-5 w-5" strokeWidth={1.85} />
          </Link>
          <Link
            href="/wallet"
            aria-label="Wallet"
            title="Wallet"
            className={`flex h-11 w-11 items-center justify-center rounded-xl hover:bg-zinc-100 ${pathname === "/wallet" ? "text-brand" : "text-zinc-800"}`}
          >
            <Wallet className="h-5 w-5" strokeWidth={1.85} />
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-800 hover:bg-zinc-100"
            aria-label="More options"
            aria-haspopup="true"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Row 2: Dedicated Discovery & Location Search Bar (Desktop/Tablet) */}
      {showSearchRow && <div className="hidden border-t border-black/10 py-3 md:block">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <form
            onSubmit={handleSearch}
            className="flex items-center gap-2 rounded-2xl border border-black/15 bg-white p-1.5 focus-within:border-brand"
          >
            <div className="flex items-center border-r border-black/10 pl-1.5 pr-2 shrink-0">
              <Select
                variant="inline"
                icon={MapPin}
                ariaLabel="City or area"
                value={selectedLocality}
                onChange={setSelectedLocality}
                className="w-52"
                options={CHENNAI_LOCALITIES.map((loc) => ({
                  value: loc.name,
                  label: loc.name,
                  group:
                    loc.city === "All" ? undefined : loc.city === "Chennai" ? "Chennai" : "Across Tamil Nadu",
                }))}
              />
            </div>

            <div className="flex items-center border-r border-black/10 pr-2 shrink-0">
              <Select
                variant="inline"
                ariaLabel="Search radius"
                value={radiusKm}
                onChange={setRadiusKm}
                className="w-36"
                options={DISTANCE_OPTIONS_KM.map((km) => ({ value: km as number, label: `Within ${km} km` }))}
              />
            </div>

            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold text-black hover:bg-brand-tint transition-colors cursor-pointer shrink-0"
            >
              <Navigation className="h-3.5 w-3.5" strokeWidth={1.75} />
              Near me
            </button>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Arena, sport or area"
              aria-label="Search arenas, sports or city"
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-black placeholder:text-zinc-400 focus:outline-none"
            />

            <Button type="submit" variant="accent" size="sm" className="shrink-0 px-4 h-9">
              <Search className="h-4 w-4" strokeWidth={2} />
              Search
            </Button>
          </form>
        </div>
      </div>}

      {gpsStatus && (
        <div className="bg-brand-tint px-4 py-1.5 text-center text-xs font-medium text-black">
          {gpsStatus}
        </div>
      )}

      {/* Mobile Utility Drawer (Secondary Portals & Quick Search) */}
      {mobileOpen && (
        <nav
          aria-label="More"
          className="animate-menu-pop origin-top-right absolute right-3 top-[calc(100%+6px)] max-h-[calc(100dvh-var(--header-offset)-var(--bottom-nav-h)-12px)] w-64 max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-2xl border border-black/10 bg-white p-1.5 shadow-layered-lg lg:hidden"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setMobileOpen(false);
          }}
        >
          <ul className="stagger-rows">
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
            <li className="my-1 border-t border-black/5" aria-hidden />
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
      )}
    </header>
  );
}
