"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { saveLocation } from "@/lib/location/saved";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Gamepad2,
  LayoutList,
  LocateFixed,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  Star,
  Zap,
} from "lucide-react";
import { VenueCard } from "@/components/customer/venue-card";
import { RecentlyViewed } from "@/components/customer/recently-viewed";
import {
  EXPLORE_SPORTS_TILES,
  SportsCategoryCard,
  type SportTile,
} from "@/components/customer/sports-category-card";
import { LeafletMap } from "@/components/common/leaflet-map";
import { BottomSheet, Chip } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { CHENNAI_LOCALITIES, DISTANCE_OPTIONS_KM, haversineDistanceKm } from "@/lib/location/chennai";
import type { Category, VenueSummary } from "@/types";
import { forgivingFilter, forgivingScore } from "@/lib/search/forgiving";

type SortKey = "nearest" | "price_asc" | "rating_desc" | "popular" | "recent";
type SheetKey = "filters" | "sort" | "price" | null;

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "popular", label: "Most popular" },
  { key: "nearest", label: "Nearest first" },
  { key: "price_asc", label: "Lowest price" },
  { key: "rating_desc", label: "Highest rated" },
  { key: "recent", label: "Recently added" },
];

const ANY_PRICE = 2500;
const PRICE_OPTIONS = [
  { value: ANY_PRICE, label: "Any price" },
  { value: 400, label: "Under ₹400" },
  { value: 700, label: "Under ₹700" },
  { value: 1200, label: "Under ₹1,200" },
];

const RATING_OPTIONS = [0, 4.0, 4.5, 4.8];

const BOOKING_MODES = [
  { key: "ALL" as const, label: "All slots" },
  { key: "INSTANT" as const, label: "Instant confirm" },
  { key: "APPROVAL_REQUIRED" as const, label: "Owner approval" },
];

interface ExploreClientProps {
  initialVenues: VenueSummary[];
  categories: Category[];
  initialCategory?: string;
  initialLocality?: string;
  initialQuery?: string;
  initialLat?: number;
  initialLng?: number;
  initialRadiusKm?: number;
  initialSort?: SortKey;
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
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [selectedSportTile, setSelectedSportTile] = useState<string>(
    EXPLORE_SPORTS_TILES.find((t) => t.categorySlug === initialCategory)?.id ?? "all"
  );
  const [locality, setLocality] = useState(initialLocality);
  const [maxPrice, setMaxPrice] = useState<number>(ANY_PRICE);
  const [minRating, setMinRating] = useState<number>(0);
  const [bookingModeFilter, setBookingModeFilter] = useState<
    "ALL" | "INSTANT" | "APPROVAL_REQUIRED"
  >("ALL");
  const [radiusKm, setRadiusKm] = useState<number>(initialRadiusKm);
  const [sort, setSort] = useState<SortKey>(initialSort);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat !== undefined && initialLng !== undefined
      ? { lat: initialLat, lng: initialLng }
      : null
  );
  // Phones and tablets switch between list and map; desktop shows both.
  const [view, setView] = useState<"list" | "map">("list");
  const [sheet, setSheet] = useState<SheetKey>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  // Keep search + filters in the URL, so Back from a venue returns to the same
  // list (and the browser restores the scroll position).
  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category) params.set("category", category);
      if (locality && locality !== "All Cities") params.set("locality", locality);
      if (sort !== "popular") params.set("sort", sort);
      const next = params.toString();
      if (next !== window.location.search.replace(/^\?/, "")) {
        window.history.replaceState(window.history.state, "", next ? `?${next}` : window.location.pathname);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query, category, locality, sort]);

  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  type Suggestion = { kind: "sport" | "area" | "venue" | "recent"; label: string; value: string };

  // Instant text suggestions (sports, areas, venues), ranked by the forgiving matcher.
  const suggestions = useMemo<Suggestion[]>(() => {
    if (!query.trim()) return [];
    const pool: Suggestion[] = [
      ...categories.map((c) => ({ kind: "sport" as const, label: c.name, value: c.slug })),
      ...CHENNAI_LOCALITIES.map((l) => ({ kind: "area" as const, label: l.name.split(",")[0], value: l.name })),
      ...initialVenues.map((v) => ({ kind: "venue" as const, label: v.name, value: v.slug })),
    ];
    return pool
      .map((sug) => ({ sug, score: forgivingScore(query, sug.label) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((r) => r.sug);
  }, [query, categories, initialVenues]);

  function loadRecentSearches() {
    try {
      setRecentSearches(JSON.parse(localStorage.getItem("pp-recent-searches") ?? "[]"));
    } catch {
      setRecentSearches([]);
    }
  }

  function rememberSearch(term: string) {
    const t = term.trim();
    if (!t) return;
    try {
      const prev: string[] = JSON.parse(localStorage.getItem("pp-recent-searches") ?? "[]");
      const next = [t, ...prev.filter((p) => p.toLowerCase() !== t.toLowerCase())].slice(0, 5);
      localStorage.setItem("pp-recent-searches", JSON.stringify(next));
    } catch {
      // storage unavailable
    }
  }

  function applySuggestion(sug: Suggestion) {
    setSearchFocused(false);
    if (sug.kind === "venue") {
      rememberSearch(sug.label);
      router.push(`/venues/${sug.value}`);
      return;
    }
    if (sug.kind === "sport") {
      setQuery("");
      setCategory(sug.value);
      setSelectedSportTile(EXPLORE_SPORTS_TILES.find((t) => t.categorySlug === sug.value)?.id ?? "all");
      rememberSearch(sug.label);
      return;
    }
    if (sug.kind === "area") {
      setQuery("");
      setLocality(sug.value);
      rememberSearch(sug.label);
      return;
    }
    setQuery(sug.value);
  }
  const closeSheet = useCallback(() => setSheet(null), []);

  function handleSelectSportTile(tile: SportTile) {
    setSelectedSportTile(tile.id);
    setCategory(tile.categorySlug);
  }

  function detectGps() {
    if (!navigator.geolocation) {
      setGpsError("Location isn't available in this browser. Pick an area instead.");
      return;
    }
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSort("nearest");
        saveLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Your current location",
          source: "gps",
        });
      },
      () => {
        setGpsError("Location permission denied. Pick an area instead.");
      },
      { timeout: 6000 }
    );
  }

  function resetFilters() {
    setQuery("");
    setCategory("");
    setSelectedSportTile("all");
    setLocality("All Cities");
    setBookingModeFilter("ALL");
    setMaxPrice(ANY_PRICE);
    setMinRating(0);
    setSort("popular");
    setCoords(null);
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
      // Forgiving: typos, prefixes and synonyms ("football" finds turfs).
      list = forgivingFilter(list, query, (v) => [v.name, v.locality, v.category_name, v.city, v.description]);
    }
    if (category) {
      list = list.filter((v) => v.category_slug === category);
    }
    const activeTile = EXPLORE_SPORTS_TILES.find((t) => t.id === selectedSportTile);
    if (activeTile?.searchHint) {
      const hint = activeTile.searchHint.toLowerCase();
      const hinted = list.filter(
        (v) =>
          v.name.toLowerCase().includes(hint) ||
          v.description.toLowerCase().includes(hint) ||
          v.category_name.toLowerCase().includes(hint)
      );
      if (hinted.length > 0) {
        list = hinted;
      }
    }
    if (locality && locality !== "All Cities" && !coords) {
      const locLower = locality.toLowerCase().split(",")[0].trim();
      list = list.filter(
        (v) =>
          v.locality.toLowerCase().includes(locLower) ||
          v.city.toLowerCase().includes(locLower)
      );
    }
    if (bookingModeFilter !== "ALL") {
      list = list.filter((v) => v.booking_mode === bookingModeFilter);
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
  }, [
    initialVenues,
    query,
    category,
    selectedSportTile,
    locality,
    bookingModeFilter,
    maxPrice,
    minRating,
    radiusKm,
    sort,
    coords,
  ]);

  // One swipe row per sport, in the category display order.
  const groups = useMemo(() => {
    const order = new Map(categories.map((c, i) => [c.slug, i]));
    const bySlug = new Map<string, { slug: string; name: string; venues: VenueSummary[] }>();
    for (const v of filteredVenues) {
      const g = bySlug.get(v.category_slug) ?? {
        slug: v.category_slug,
        name: v.category_name,
        venues: [],
      };
      g.venues.push(v);
      bySlug.set(v.category_slug, g);
    }
    return [...bySlug.values()].sort(
      (a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99)
    );
  }, [filteredVenues, categories]);

  const recreationVenues = useMemo(
    () =>
      initialVenues.filter((v) =>
        ["gaming", "bowling", "gym", "other"].includes(v.category_slug)
      ),
    [initialVenues]
  );

  const activeFilterCount =
    (locality !== "All Cities" ? 1 : 0) +
    (maxPrice !== ANY_PRICE ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (bookingModeFilter !== "ALL" ? 1 : 0) +
    (coords ? 1 : 0);

  const sortLabel = SORT_OPTIONS.find((o) => o.key === sort)?.label ?? "Sort";
  const activeFilterChips = [
    query.trim() && { label: `“${query.trim()}”`, clear: () => setQuery("") },
    category && {
      label: categories.find((c) => c.slug === category)?.name ?? category,
      clear: () => {
        setCategory("");
        setSelectedSportTile("all");
      },
    },
    locality && locality !== "All Cities" && { label: locality.split(",")[0], clear: () => setLocality("All Cities") },
    maxPrice !== ANY_PRICE && { label: `Under ₹${maxPrice}`, clear: () => setMaxPrice(ANY_PRICE) },
    minRating > 0 && { label: `${minRating}+ rating`, clear: () => setMinRating(0) },
    bookingModeFilter !== "ALL" && { label: "Instant only", clear: () => setBookingModeFilter("ALL") },
    coords && { label: `Within ${radiusKm} km`, clear: () => setCoords(null) },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  const priceLabel = PRICE_OPTIONS.find((o) => o.value === maxPrice)?.label ?? "Price";
  const mapCenter = coords ?? { lat: 13.025, lng: 80.22 };

  const mapNode = (heightClass: string) => (
    <LeafletMap
      centerLat={mapCenter.lat}
      centerLng={mapCenter.lng}
      zoom={11}
      heightClass={heightClass}
      markers={filteredVenues.map((v) => ({
        id: v.id,
        title: v.name,
        subtitle: `${v.locality} • ${v.category_name}`,
        latitude: v.latitude,
        longitude: v.longitude,
        priceLabel: `₹${v.starting_price}`,
      }))}
    />
  );

  const showResultsFooter = (
    <div className="flex gap-3">
      <Button type="button" variant="outline" className="h-12 flex-1" onClick={resetFilters}>
        Reset
      </Button>
      <Button type="button" variant="accent" className="h-12 flex-[2]" onClick={closeSheet}>
        Show {filteredVenues.length} venues
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 pt-5 pb-8 sm:px-6">
      {/* Title + search */}
      <section className="space-y-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold text-black">Explore</h1>
          <span className="rounded-full bg-black px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
            {filteredVenues.length} venues
          </span>
        </div>
        <div className="relative">
          <label className="flex h-12 items-center gap-2.5 rounded-xl bg-zinc-100 px-4 focus-within:ring-2 focus-within:ring-black">
            <Search className="h-5 w-5 shrink-0 text-zinc-600" />
            <span className="sr-only">Search venues</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                loadRecentSearches();
                setSearchFocused(true);
              }}
              onBlur={() => {
                setTimeout(() => setSearchFocused(false), 120);
                if (query.trim()) rememberSearch(query);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  rememberSearch(query);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              placeholder="Search arena, sport or area"
              aria-describedby="explore-search-hint"
              className="w-full bg-transparent text-sm font-medium text-black placeholder:text-zinc-600 outline-none"
            />
          </label>
          <p id="explore-search-hint" className="sr-only">
            Typos are fine. Try a sport like turf, an area like Velachery, or a venue name.
          </p>
          {/* Text suggestions appear instantly, before any image results */}
          {searchFocused && (suggestions.length > 0 || (!query.trim() && recentSearches.length > 0)) && (
            <ul className="animate-menu-pop absolute inset-x-0 top-full z-30 mt-2 origin-top overflow-hidden rounded-xl border border-black/10 bg-white p-1 shadow-lg">
              {!query.trim() && (
                <li className="px-3 pt-2 pb-1 text-xs font-semibold text-zinc-600">Recent searches</li>
              )}
              {(query.trim() ? suggestions : recentSearches.map((r) => ({ kind: "recent" as const, label: r, value: r }))).map(
                (sug, i) => (
                  <li key={`${sug.kind}-${sug.label}`} className="animate-stack-in" style={{ animationDelay: `${i * 25}ms` }}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => applySuggestion(sug)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-black hover:bg-zinc-100 cursor-pointer"
                    >
                      <span className="w-14 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-zinc-600">
                        {sug.kind === "sport" ? "Sport" : sug.kind === "area" ? "Area" : sug.kind === "venue" ? "Venue" : "Recent"}
                      </span>
                      <span className="truncate font-medium">{sug.label}</span>
                    </button>
                  </li>
                )
              )}
            </ul>
          )}
        </div>
      </section>

      <RecentlyViewed />

      {/* Browse by sport */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-black">Browse by sport</h2>
          <Link
            href="/categories"
            className="inline-flex items-center gap-0.5 text-sm font-bold text-black hover:underline"
          >
            All categories <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="-mx-4 flex gap-2.5 overflow-x-auto no-scrollbar mask-scroll-x px-4 pb-1 sm:-mx-6 sm:px-6">
          {EXPLORE_SPORTS_TILES.map((tile) => (
            <SportsCategoryCard
              key={tile.id}
              tile={tile}
              active={selectedSportTile === tile.id}
              onSelect={handleSelectSportTile}
            />
          ))}
        </div>
      </section>

      {/* Sticky filter bar: result count + filters stay in reach while scrolling */}
      <div className="sticky-under-header sticky z-30 -mx-4 border-b border-black/5 bg-background/85 px-4 pt-2 pb-2.5 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-black tabular-nums" aria-live="polite">
            {filteredVenues.length} {filteredVenues.length === 1 ? "venue" : "venues"}
            {activeFilterCount > 0 && (
              <span className="font-medium text-zinc-600"> · {activeFilterCount} {activeFilterCount === 1 ? "filter" : "filters"} on</span>
            )}
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="-my-2 h-10 px-1 text-sm font-semibold text-black underline underline-offset-2 cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar mask-scroll-x px-4 sm:-mx-6 sm:px-6">
        <Chip selected={activeFilterCount > 0} onClick={() => setSheet("filters")}>
          <SlidersHorizontal className="h-4 w-4" />
          Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
        </Chip>
        <Chip selected={sort !== "popular"} onClick={() => setSheet("sort")}>
          {sortLabel} <ChevronDown className="h-4 w-4" />
        </Chip>
        <Chip selected={maxPrice !== ANY_PRICE} onClick={() => setSheet("price")}>
          {priceLabel} <ChevronDown className="h-4 w-4" />
        </Chip>
        <Chip
          selected={bookingModeFilter === "INSTANT"}
          onClick={() =>
            setBookingModeFilter(bookingModeFilter === "INSTANT" ? "ALL" : "INSTANT")
          }
        >
          <Zap className="h-4 w-4" /> Instant
        </Chip>
        <Chip selected={coords !== null} onClick={detectGps}>
          <LocateFixed className="h-4 w-4" /> Near me
        </Chip>
      </div>

      </div>

      {gpsError && (
        <p className="rounded-xl bg-brand-tint px-3 py-2 text-xs font-medium text-black">
          {gpsError}
        </p>
      )}

      {/* List / Map switch (phones and tablets) */}
      <GlideTabs
        ariaLabel="View"
        className="lg:hidden"
        value={view}
        onChange={setView}
        items={[
          { key: "list", label: "List", icon: LayoutList },
          { key: "map", label: "Map", icon: MapIcon },
        ]}
      />

      {/* Results */}
      <div className="lg:grid lg:grid-cols-12 lg:gap-6">
        <div className={`lg:col-span-7 ${view === "map" ? "hidden lg:block" : ""}`}>
          {filteredVenues.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-center sm:p-8">
              <Search className="mx-auto h-8 w-8 text-zinc-500" />
              <h2 className="mt-3 text-lg font-bold text-black">
                {query.trim() ? `No venues match “${query.trim()}”` : "No venues match these filters"}
              </h2>
              <p className="prose-width mx-auto mt-1 text-sm text-zinc-600">
                {query.trim()
                  ? "Search works with a sport (turf, badminton), an area (Velachery, OMR) or a venue name. Small typos are fine."
                  : "Each filter narrows the list. Remove one below to see more venues."}
              </p>
              {activeFilterChips.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={chip.clear}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-zinc-300 bg-white px-3 text-sm font-medium text-black hover:border-black cursor-pointer"
                    >
                      {chip.label} <span aria-hidden>✕</span>
                      <span className="sr-only">Remove this filter</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="mt-5">
                <p className="text-xs font-semibold text-zinc-600">Try one of these</p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  {["Turf", "Badminton", "Swimming", "Velachery", "Gaming"].map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        resetFilters();
                        setQuery(term);
                      }}
                      className="h-9 rounded-full bg-zinc-100 px-3.5 text-sm font-medium text-black hover:bg-zinc-200 cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
              <Button type="button" variant="outline" className="mt-5" onClick={resetFilters}>
                Clear search and filters
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group) => (
                <section key={group.slug} className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-black">
                      {group.name}{" "}
                      <span className="font-medium text-zinc-500">· {group.venues.length}</span>
                    </h2>
                    {!category && group.venues.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCategory(group.slug);
                          setSelectedSportTile(
                            EXPLORE_SPORTS_TILES.find((t) => t.categorySlug === group.slug)?.id ??
                              "all"
                          );
                        }}
                        className="inline-flex items-center gap-0.5 text-sm font-bold text-black hover:underline cursor-pointer"
                      >
                        See all <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto no-scrollbar mask-scroll-x px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
                    {group.venues.map((venue) => (
                      <div
                        key={venue.id}
                        className="w-[82%] max-w-[320px] shrink-0 snap-start sm:w-[46%] lg:w-[300px]"
                      >
                        <VenueCard venue={venue} />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Map: full view on phones when "Map" is picked; always beside the list on desktop */}
        <div className={`lg:col-span-5 ${view === "map" ? "" : "hidden lg:block"}`}>
          <div className="lg:sticky lg:top-24">
            <div className="lg:hidden">{view === "map" && mapNode("h-[calc(100dvh-22rem)] min-h-[380px]")}</div>
            <div className="hidden lg:block">{mapNode("h-[560px]")}</div>
          </div>
        </div>
      </div>

      {/* E-sports & recreation */}
      {recreationVenues.length > 0 && view === "list" && (
        <section className="space-y-3">
          <div className="flex items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                <Gamepad2 className="h-3.5 w-3.5" />
                E-sports &amp; Recreation
              </span>
              <h2 className="mt-2 text-lg font-bold text-black">
                Gaming, bowling &amp; indoor action
              </h2>
            </div>
            <Link
              href="/explore?category=gaming"
              className="inline-flex shrink-0 items-center gap-0.5 text-sm font-bold text-black hover:underline"
            >
              See all <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto no-scrollbar mask-scroll-x px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
            {recreationVenues.map((venue) => (
              <div
                key={venue.id}
                className="w-[82%] max-w-[320px] shrink-0 snap-start sm:w-[46%] lg:w-[300px]"
              >
                <VenueCard venue={venue} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sheets */}
      <BottomSheet open={sheet === "sort"} onClose={closeSheet} title="Sort by">
        <div className="flex flex-col">
          {SORT_OPTIONS.map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => {
                setSort(o.key);
                if (o.key === "nearest" && !coords) detectGps();
                closeSheet();
              }}
              className="flex h-12 items-center justify-between border-b border-black/5 text-left text-[15px] font-semibold text-black cursor-pointer last:border-0"
            >
              {o.label}
              <span
                className={`h-5 w-5 rounded-full border-2 ${
                  sort === o.key ? "border-black bg-black ring-2 ring-inset ring-white" : "border-zinc-300"
                }`}
              />
            </button>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === "price"} onClose={closeSheet} title="Price per hour">
        <div className="flex flex-wrap gap-2 py-1">
          {PRICE_OPTIONS.map((o) => (
            <Chip
              key={o.value}
              selected={maxPrice === o.value}
              onClick={() => {
                setMaxPrice(o.value);
                closeSheet();
              }}
            >
              {o.label}
            </Chip>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet
        open={sheet === "filters"}
        onClose={closeSheet}
        title="Filters"
        footer={showResultsFooter}
      >
        <div className="space-y-5 py-1">
          <FilterGroup title="Sort by">
            {SORT_OPTIONS.map((o) => (
              <Chip key={o.key} selected={sort === o.key} onClick={() => setSort(o.key)}>
                {o.label}
              </Chip>
            ))}
          </FilterGroup>

          <FilterGroup title="Price per hour">
            {PRICE_OPTIONS.map((o) => (
              <Chip key={o.value} selected={maxPrice === o.value} onClick={() => setMaxPrice(o.value)}>
                {o.label}
              </Chip>
            ))}
          </FilterGroup>

          <FilterGroup title="Rating">
            {RATING_OPTIONS.map((r) => (
              <Chip key={r} selected={minRating === r} onClick={() => setMinRating(r)}>
                {r === 0 ? "Any" : (
                  <>
                    {r}+ <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                  </>
                )}
              </Chip>
            ))}
          </FilterGroup>

          <FilterGroup title="Booking">
            {BOOKING_MODES.map((m) => (
              <Chip
                key={m.key}
                selected={bookingModeFilter === m.key}
                onClick={() => setBookingModeFilter(m.key)}
              >
                {m.key === "INSTANT" && <Zap className="h-3.5 w-3.5" />}
                {m.label}
              </Chip>
            ))}
          </FilterGroup>

          <FilterGroup title="Area">
            {CHENNAI_LOCALITIES.map((l) => (
              <Chip
                key={l.name}
                selected={locality === l.name && !coords}
                onClick={() => {
                  setCoords(null);
                  setLocality(l.name);
                }}
              >
                {l.name.replace(", Chennai", "")}
              </Chip>
            ))}
          </FilterGroup>

          <FilterGroup
            title="Distance"
            hint={coords ? undefined : "Uses your location. Tap Near me first."}
          >
            {DISTANCE_OPTIONS_KM.map((d) => (
              <Chip key={d} selected={radiusKm === d} onClick={() => setRadiusKm(d)}>
                Within {d} km
              </Chip>
            ))}
          </FilterGroup>
        </div>
      </BottomSheet>
    </div>
  );
}

function FilterGroup({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-black">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
