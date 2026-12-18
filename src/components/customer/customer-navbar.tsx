"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Search,
  Navigation,
  User,
  Menu,
  X,
  Building2,
  ShieldCheck,
  MessageCircle,
  Settings,
  LogOut,
  LogIn,
} from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import { MOBILE_NAV_TABS } from "@/components/customer/main-bottom-navigation";
import { Button } from "@/components/ui/button";
import { ThemeSwitchRow, ThemeToggle } from "@/components/ui/theme-toggle";
import { CHENNAI_LOCALITIES, DISTANCE_OPTIONS_KM } from "@/lib/location/chennai";

interface CustomerNavbarProps {
  userEmail?: string | null;
  userName?: string | null;
  roles?: string[];
  unreadMessagesCount?: number;
  isDemo?: boolean;
}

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
  const [searchOpen, setSearchOpen] = useState(false);
  const [barQuery, setBarQuery] = useState("");
  // Close the drawer as soon as the page changes.
  const [openedOnPath, setOpenedOnPath] = useState(pathname);
  if (openedOnPath !== pathname) {
    setOpenedOnPath(pathname);
    setMobileOpen(false);
    setSearchOpen(false);
  }

  // Header slides away while scrolling down and returns on the first scroll up.
  const headerRef = useRef<HTMLElement>(null);
  const keepHeader = mobileOpen || searchOpen;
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

  function submitBarSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = barQuery.trim();
    setSearchOpen(false);
    router.push(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
  }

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
      setGpsStatus("GPS unavailable — select a Chennai locality manually.");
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
        setGpsStatus("Location permission denied — choose a Chennai area from the list.");
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  }

  return (
    <header ref={headerRef} className="site-header sticky top-0 z-40 border-b border-black/10 bg-white/95 backdrop-blur-md">
      {searchOpen && (
        <form
          role="search"
          onSubmit={submitBarSearch}
          onKeyDown={(e) => e.key === "Escape" && setSearchOpen(false)}
          className="animate-search-expand absolute inset-x-0 top-0 z-50 flex h-16 items-center gap-2 bg-white px-3 sm:px-6"
        >
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-black hover:bg-zinc-100 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <label className="flex h-11 flex-1 items-center gap-2 rounded-xl bg-zinc-100 px-3.5 focus-within:ring-2 focus-within:ring-black">
            <Search className="h-4.5 w-4.5 shrink-0 text-zinc-600" />
            <span className="sr-only">Search venues</span>
            <input
              autoFocus
              type="search"
              enterKeyHint="search"
              value={barQuery}
              onChange={(e) => setBarQuery(e.target.value)}
              placeholder="Turf, badminton, Velachery…"
              className="w-full bg-transparent text-sm font-medium text-black placeholder:text-zinc-600 outline-none"
            />
          </label>
          <Button type="submit" variant="accent" size="sm" className="shrink-0">
            Search
          </Button>
        </form>
      )}
      {/* Row 1: Primary Brand, Desktop 5-Section Navigation & Portals */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-7 shrink-0">
          <BrandLogo href="/" subtitle="Sports & Arenas" />
          <nav className="hidden items-center gap-5 text-sm font-semibold text-zinc-700 md:flex">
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
                  className={`relative inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active
                      ? "text-black"
                      : "text-zinc-700 hover:text-black"
                  }`}
                >
                  {tab.label}
                  {tab.key === "messages" && unreadMessagesCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white tabular-nums">
                      {unreadMessagesCount}
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              href="/bookings"
              className={`whitespace-nowrap transition-colors ${
                pathname.startsWith("/bookings")
                  ? "text-black"
                  : "text-zinc-700 hover:text-black"
              }`}
            >
              My Bookings
            </Link>
          </nav>
        </div>

        {/* Right Portals & Auth (Desktop) */}
        <div className="hidden items-center gap-2.5 md:flex shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search venues"
            aria-expanded={searchOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <Search className="h-5 w-5" strokeWidth={1.85} />
          </button>
          <ThemeToggle />
          <Link
            href="/owner/dashboard"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
          >
            <Building2 className="h-4 w-4 text-brand" strokeWidth={1.75} />
            Partner Hub
          </Link>
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
          >
            <ShieldCheck className="h-4 w-4 text-zinc-800" strokeWidth={1.75} />
            Admin
          </Link>

          <span className="h-5 w-px bg-zinc-200 mx-1" aria-hidden="true" />

          {userEmail ? (
            <Link href="/profile">
              <Button variant="outline" size="sm" className="whitespace-nowrap px-3.5">
                <User className="h-4 w-4" strokeWidth={1.75} />
                <span>{userName ?? userEmail.split("@")[0]}</span>
                {roles.includes("ADMIN") ? " (Admin)" : ""}
              </Button>
            </Link>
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

        {/* Mobile Quick Actions (Bottom Bar handles 5 primary destinations) */}
        <div className="flex items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search venues"
            aria-expanded={searchOpen}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <Search className="h-5 w-5" strokeWidth={1.85} />
          </button>
          <Link
            href="/messages"
            aria-label="Messages"
            className="relative flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.85} />
            {unreadMessagesCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-brand ring-2 ring-white" />
            )}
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
      <div className="hidden border-t border-black/5 bg-zinc-50/85 py-2.5 md:block">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <form
            onSubmit={handleSearch}
            className="mx-auto flex max-w-4xl items-center gap-2 rounded-2xl border border-black/10 bg-white p-1.5 shadow-2xs focus-within:border-brand"
          >
            <div className="flex items-center gap-2 border-r border-black/10 pl-2.5 pr-3 shrink-0">
              <MapPin className="h-4 w-4 text-brand shrink-0" strokeWidth={1.75} />
              <select
                aria-label="Select city or locality"
                value={selectedLocality}
                onChange={(e) => setSelectedLocality(e.target.value)}
                className="bg-transparent text-sm font-semibold text-black focus:outline-none cursor-pointer"
              >
                {CHENNAI_LOCALITIES.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center border-r border-black/10 pr-3 shrink-0">
              <select
                aria-label="Search radius"
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className="bg-transparent text-sm font-medium text-zinc-700 focus:outline-none tabular-nums cursor-pointer"
              >
                {DISTANCE_OPTIONS_KM.map((km) => (
                  <option key={km} value={km}>
                    Within {km} km
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleUseGps}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold text-black hover:bg-brand-tint transition-colors cursor-pointer shrink-0"
            >
              <Navigation className="h-3.5 w-3.5" strokeWidth={1.75} />
              Near Me
            </button>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search football turf, gym, swimming, badminton, or city..."
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-black placeholder:text-zinc-400 focus:outline-none"
            />

            <Button type="submit" variant="accent" size="sm" className="shrink-0 px-4 h-9">
              <Search className="h-4 w-4" strokeWidth={2} />
              Search
            </Button>
          </form>
        </div>
      </div>

      {gpsStatus && (
        <div className="bg-brand-tint px-4 py-1.5 text-center text-xs font-medium text-black">
          {gpsStatus}
        </div>
      )}

      {/* Mobile Utility Drawer (Secondary Portals & Quick Search) */}
      {mobileOpen && (
        <nav
          aria-label="More"
          className="animate-menu-pop origin-top-right absolute right-3 top-[calc(100%+6px)] w-64 rounded-2xl border border-black/10 bg-white p-1.5 shadow-layered-lg md:hidden"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setMobileOpen(false);
          }}
        >
          <ul className="stagger-rows">
            <li>
              <Link href="/owner/dashboard" className={drawerItem}>
                <Building2 className="h-5 w-5 text-brand" strokeWidth={1.75} /> Partner Hub
              </Link>
            </li>
            <li>
              <Link href="/admin/dashboard" className={drawerItem}>
                <ShieldCheck className="h-5 w-5 text-zinc-700" strokeWidth={1.75} /> Admin
              </Link>
            </li>
            <li>
              <Link
                href="/profile#settings"
                className={drawerItem}
                onClick={() => window.setTimeout(() => window.dispatchEvent(new Event("hashchange")), 60)}
              >
                <Settings className="h-5 w-5 text-zinc-700" strokeWidth={1.75} /> Settings
              </Link>
            </li>
            <li className="px-3 py-2.5">
              <ThemeSwitchRow />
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
                  <LogIn className="h-5 w-5 text-zinc-700" strokeWidth={1.75} /> Log in or sign up
                </Link>
              )}
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
