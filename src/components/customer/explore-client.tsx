"use client";

import { useMemo, useState } from "react";
import { MapPin, Navigation, SlidersHorizontal, Map as MapIcon, LayoutGrid } from "lucide-react";
import { VenueCard } from "@/components/customer/venue-card";
import { LeafletMap } from "@/components/common/leaflet-map";
import { Button } from "@/components/ui/button";
import { CHENNAI_LOCALITIES, DISTANCE_OPTIONS_KM, haversineDistanceKm } from "@/lib/location/chennai";
import type { Category, VenueSummary } from "@/types";

interface ExploreClientProps {
  initialVenues: VenueSummary[];
  categories: Category[];
  initialCategory?: string;
  initialLocality?: string;
  initialQuery?: string;
  initialLat?: number;
  initialLng?: number;
  initialRadiusKm?: number;
  initialSort?: "nearest" | "price_asc" | "rating_desc" | "popular" | "recent";
}

export function ExploreClient({
  initialVenues,
  categories,
  initialCategory = "",
  initialLocality = "All Cities",
  initialQuery = "",
  initialLat,
  initialLng,
  initialRadiusKm = 25,
  initialSort = "popular",
}: ExploreClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [locality, setLocality] = useState(initialLocality);
  const [maxPrice, setMaxPrice] = useState<number>(2500);
  const [minRating, setMinRating] = useState<number>(0);
  const [radiusKm, setRadiusKm] = useState<number>(initialRadiusKm);
  const [sort, setSort] = useState(initialSort);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat !== undefined && initialLng !== undefined
      ? { lat: initialLat, lng: initialLng }
      : null
  );
  const [showMap, setShowMap] = useState(true);
  const [gpsError, setGpsError] = useState<string | null>(null);

  function detectGps() {
    if (!navigator.geolocation) {
      setGpsError("Browser geolocation unavailable. Select a Chennai locality manually.");
      return;
    }
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort("nearest");
      },
      () => {
        setGpsError("Location permission denied. Using manual Chennai locality selection.");
      },
      { timeout: 6000 }
    );
  }

  const filteredVenues = useMemo(() => {
    let list = initialVenues.map((v) => {
      const activeCenter =
        coords ??
        (locality && locality !== "All Cities"
          ? (() => {
              const found = CHENNAI_LOCALITIES.find((l) =>
                l.name.toLowerCase().includes(locality.toLowerCase())
              );
              return found ? { lat: found.latitude, lng: found.longitude } : null;
            })()
          : null);

      const dist = activeCenter
        ? haversineDistanceKm(activeCenter.lat, activeCenter.lng, v.latitude, v.longitude)
        : v.distance_km ?? null;

      return { ...v, distance_km: dist };
    });

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          v.locality.toLowerCase().includes(q) ||
          v.category_name.toLowerCase().includes(q)
      );
    }
    if (category) {
      list = list.filter((v) => v.category_slug === category);
    }
    if (locality && locality !== "All Cities" && !coords) {
      const locLower = locality.toLowerCase().split(",")[0].trim();
      list = list.filter(
        (v) =>
          v.locality.toLowerCase().includes(locLower) ||
          v.city.toLowerCase().includes(locLower)
      );
    }
    list = list.filter(
      (v) => v.starting_price <= maxPrice && v.average_rating >= minRating
    );
    if (coords) {
      list = list.filter((v) => (v.distance_km ?? 999) <= radiusKm);
    }

    switch (sort) {
      case "nearest":
        list.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
        break;
      case "price_asc":
        list.sort((a, b) => a.starting_price - b.starting_price);
        break;
      case "rating_desc":
        list.sort((a, b) => b.average_rating - a.average_rating);
        break;
      case "recent":
        list.sort((a, b) => b.created_at.localeCompare(a.created_at));
        break;
      default:
        list.sort((a, b) => b.total_bookings - a.total_bookings);
    }

    return list;
  }, [initialVenues, query, category, locality, maxPrice, minRating, radiusKm, sort, coords]);

  const mapCenter = coords ?? { lat: 13.025, lng: 80.22 };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 text-[#FF5500]" />
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-normal text-[#09090B]">
              Explore Arenas
            </h1>
            <span className="rounded-full bg-[#09090B] px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
              {filteredVenues.length} venues
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={detectGps}>
              <Navigation className="h-3.5 w-3.5 text-[#FF5500]" />
              Use GPS
            </Button>
            <Button
              type="button"
              variant={showMap ? "default" : "outline"}
              size="sm"
              onClick={() => setShowMap(!showMap)}
            >
              {showMap ? <LayoutGrid className="h-3.5 w-3.5" /> : <MapIcon className="h-3.5 w-3.5" />}
              {showMap ? "Hide Map" : "Show Map"}
            </Button>
          </div>
        </div>

        {gpsError && (
          <p className="mt-2 rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-900">
            {gpsError}
          </p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search arena or area..."
            className="h-10 rounded-xl border border-zinc-200 px-3 text-sm focus:border-[#FF5500] focus:outline-none"
          />

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={locality}
            onChange={(e) => {
              setCoords(null);
              setLocality(e.target.value);
            }}
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium"
          >
            {CHENNAI_LOCALITIES.map((l) => (
              <option key={l.name} value={l.name}>
                {l.name}
              </option>
            ))}
          </select>

          <select
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium"
          >
            {DISTANCE_OPTIONS_KM.map((d) => (
              <option key={d} value={d}>
                Within {d} km
              </option>
            ))}
          </select>

          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm font-medium"
          >
            <option value={2500}>Any Price (up to ₹2,500)</option>
            <option value={400}>Under ₹400</option>
            <option value={700}>Under ₹700</option>
            <option value={1200}>Under ₹1,200</option>
          </select>

          <select
            value={sort}
            onChange={(e) =>
              setSort(
                e.target.value as
                  | "nearest"
                  | "price_asc"
                  | "rating_desc"
                  | "popular"
                  | "recent"
              )
            }
            className="h-10 rounded-xl border border-zinc-200 bg-white px-3 text-sm font-bold text-[#09090B]"
          >
            <option value="popular">Sort: Most Popular</option>
            <option value="nearest">Sort: Nearest First</option>
            <option value="price_asc">Sort: Lowest Price</option>
            <option value="rating_desc">Sort: Highest Rated</option>
            <option value="recent">Sort: Recently Added</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
          <span className="font-bold uppercase tracking-wider">Min Rating:</span>
          {[0, 4.0, 4.5, 4.8].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setMinRating(r)}
              className={`rounded-full px-3 py-1 font-bold cursor-pointer transition-colors ${
                minRating === r
                  ? "bg-[#FF5500] text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {r === 0 ? "Any" : `${r}+ ★`}
            </button>
          ))}
        </div>
      </div>

      <div className={`mt-6 grid gap-6 ${showMap ? "lg:grid-cols-12" : ""}`}>
        <div className={showMap ? "lg:col-span-7" : ""}>
          {filteredVenues.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-12 text-center">
              <MapPin className="mx-auto h-8 w-8 text-zinc-400" />
              <h2 className="mt-3 font-display text-xl font-bold uppercase text-[#09090B]">
                No venues match these filters
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
                Try increasing your radius to 25 km or clearing category filters.
              </p>
              <Button
                type="button"
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setQuery("");
                  setCategory("");
                  setLocality("All Cities");
                  setMaxPrice(2500);
                  setMinRating(0);
                  setCoords(null);
                }}
              >
                Reset filters
              </Button>
            </div>
          ) : (
            <div className={`grid gap-5 ${showMap ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
              {filteredVenues.map((venue) => (
                <VenueCard key={venue.id} venue={venue} />
              ))}
            </div>
          )}
        </div>

        {showMap && (
          <div className="lg:col-span-5">
            <div className="sticky top-24">
              <LeafletMap
                centerLat={mapCenter.lat}
                centerLng={mapCenter.lng}
                zoom={11}
                heightClass="h-[560px]"
                markers={filteredVenues.map((v) => ({
                  id: v.id,
                  title: v.name,
                  subtitle: `${v.locality} • ${v.category_name}`,
                  latitude: v.latitude,
                  longitude: v.longitude,
                  priceLabel: `₹${v.starting_price}`,
                }))}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
