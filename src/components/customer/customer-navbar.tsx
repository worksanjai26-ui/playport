"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MapPin,
  Search,
  Navigation,
  User,
  Menu,
  X,
  Building2,
  ShieldCheck,
  CalendarCheck,
  MessageCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";
import { MOBILE_NAV_TABS } from "@/components/customer/main-bottom-navigation";
import { Button } from "@/components/ui/button";
import { CHENNAI_LOCALITIES, DISTANCE_OPTIONS_KM } from "@/lib/location/chennai";

interface CustomerNavbarProps {
  userEmail?: string | null;
  userName?: string | null;
  roles?: string[];
  unreadMessagesCount?: number;
}

export function CustomerNavbar({
  userEmail,
  userName,
  roles = [],
  unreadMessagesCount = 0,
}: CustomerNavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocality, setSelectedLocality] = useState("All Cities");
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [gpsStatus, setGpsStatus] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);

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
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur-md">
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
                      ? "text-[#FF5500]"
                      : "text-zinc-700 hover:text-[#FF5500]"
                  }`}
                >
                  {tab.label}
                  {tab.key === "messages" && unreadMessagesCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF5500] px-1 text-[10px] font-bold text-white tabular-nums">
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
                  ? "text-[#FF5500]"
                  : "text-zinc-700 hover:text-[#FF5500]"
              }`}
            >
              My Bookings
            </Link>
          </nav>
        </div>

        {/* Right Portals & Auth (Desktop) */}
        <div className="hidden items-center gap-2.5 md:flex shrink-0">
          <Link
            href="/owner/dashboard"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors"
          >
            <Building2 className="h-4 w-4 text-[#FF5500]" strokeWidth={1.75} />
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
          <Link
            href="/explore"
            aria-label="Search venues"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100"
          >
            <Search className="h-5 w-5" strokeWidth={1.85} />
          </Link>
          <Link
            href="/messages"
            aria-label="Messages"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.85} />
            {unreadMessagesCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#FF5500] ring-2 ring-white" />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-800 hover:bg-zinc-100"
            aria-label="More options"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Row 2: Dedicated Discovery & Location Search Bar (Desktop/Tablet) */}
      <div className="hidden border-t border-zinc-100 bg-zinc-50/85 py-2.5 md:block">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <form
            onSubmit={handleSearch}
            className="mx-auto flex max-w-4xl items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-2xs focus-within:border-[#FF5500]"
          >
            <div className="flex items-center gap-2 border-r border-zinc-200 pl-2.5 pr-3 shrink-0">
              <MapPin className="h-4 w-4 text-[#FF5500] shrink-0" strokeWidth={1.75} />
              <select
                aria-label="Select city or locality"
                value={selectedLocality}
                onChange={(e) => setSelectedLocality(e.target.value)}
                className="bg-transparent text-sm font-semibold text-[#09090B] focus:outline-none cursor-pointer"
              >
                {CHENNAI_LOCALITIES.map((loc) => (
                  <option key={loc.name} value={loc.name}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center border-r border-zinc-200 pr-3 shrink-0">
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
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#FF5500] hover:bg-orange-50 transition-colors cursor-pointer shrink-0"
            >
              <Navigation className="h-3.5 w-3.5" strokeWidth={1.75} />
              Near Me
            </button>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search football turf, gym, swimming, badminton, or city..."
              className="min-w-0 flex-1 bg-transparent px-2 text-sm text-[#09090B] placeholder:text-zinc-400 focus:outline-none"
            />

            <Button type="submit" variant="accent" size="sm" className="shrink-0 px-4 h-9">
              <Search className="h-4 w-4" strokeWidth={2} />
              Search
            </Button>
          </form>
        </div>
      </div>

      {gpsStatus && (
        <div className="bg-orange-50 px-4 py-1.5 text-center text-xs font-medium text-orange-900">
          {gpsStatus}
        </div>
      )}

      {/* Mobile Utility Drawer (Secondary Portals & Quick Search) */}
      {mobileOpen && (
        <div className="border-t border-zinc-200 bg-white px-4 py-4 space-y-3 md:hidden">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search sports & entertainment arenas..."
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <Button type="submit" variant="accent" size="sm">
              Search
            </Button>
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
            <Link
              href="/bookings"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-zinc-100 px-3 py-2.5 flex items-center gap-1.5"
            >
              <CalendarCheck className="h-4 w-4 text-[#FF5500]" /> My Bookings
            </Link>
            <Link
              href="/categories"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-zinc-100 px-3 py-2.5"
            >
              All Sports
            </Link>
            <Link
              href="/owner/dashboard"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[#09090B] text-white px-3 py-2.5"
            >
              Partner Hub
            </Link>
            <Link
              href="/admin/dashboard"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-zinc-900 text-[#FF5500] px-3 py-2.5"
            >
              Admin
            </Link>
          </div>
          {!userEmail && (
            <div className="flex gap-2 pt-1">
              <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                <Button variant="outline" className="w-full">
                  Log in
                </Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1">
                <Button variant="accent" className="w-full">
                  Sign up
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
