"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { saveLocation } from "@/lib/location/saved";
import {
  ArrowDownUp,
  ChevronDown,
  ChevronRight,
  LayoutList,
  LocateFixed,
  Map as MapIcon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { VenueCard } from "@/components/customer/venue-card";
import {
  ANY_PRICE,
  DEFAULT_FILTERS,
  EXPLORE_SPORTS_TILES,
  type BookingMode,
  type Filters,
  type SortKey,
} from "@/lib/explore-filters";
import { MapView } from "@/components/common/map-view";
import { BottomSheet, Chip } from "@/components/ui/bottom-sheet";
import { useReflow } from "@/hooks/use-reflow";
import { Button } from "@/components/ui/button";
import { CHENNAI_LOCALITIES, DISTANCE_OPTIONS_KM, haversineDistanceKm } from "@/lib/location/chennai";
import type { Category, VenueSummary } from "@/types";
import { forgivingFilter, suggestCorrection } from "@/lib/search/forgiving";

type SheetKey = "filters" | "sort" | null;

const SORT_OPTIONS: { key: SortKey; label: string; short: string }[] = [
  { key: "popular", label: "Recommended", short: "Recommended" },
  { key: "price_asc", label: "Price: low to high", short: "Price ↑" },
  { key: "price_desc", label: "Price: high to low", short: "Price ↓" },
  { key: "rating_desc", label: "Customer rating", short: "Top rated" },
  { key: "nearest", label: "Nearest first", short: "Nearest" },
  { key: "recent", label: "Newest first", short: "Newest" },
];

const PRICE_OPTIONS = [
  { value: ANY_PRICE, label: "Any price" },
  { value: 400, label: "Under ₹400" },
  { value: 700, label: "Under ₹700" },
  { value: 1200, label: "Under ₹1,200" },
];
const RATING_OPTIONS = [0, 4.0, 4.5, 4.8];
const BOOKING_MODES: { key: BookingMode; label: string }[] = [
  { key: "ALL", label: "Any" },
  { key: "INSTANT", label: "Instant confirm" },
  { key: "APPROVAL_REQUIRED", label: "Owner approval" },
];

type VenueWithDistance = VenueSummary & { distance_km: number | null };

function localityCentre(locality: string) {
  if (!locality || locality === "All Cities") return null;
  const found = CHENNAI_LOCALITIES.find((l) => l.name.toLowerCase().includes(locality.toLowerCase()));
  return found ? { lat: found.latitude, lng: found.longitude } : null;
}

/** Applies the search text and filters (not the sort). Pure, so the sheet can count "what if". */
function applyFilters(venues: VenueSummary[], f: Filters, query: string): VenueWithDistance[] {
  const centre = f.coords ?? localityCentre(f.locality);
  let list: VenueWithDistance[] = venues.map((v) => ({
    ...v,
    distance_km: centre ? haversineDistanceKm(centre.lat, centre.lng, v.latitude, v.longitude) : v.distance_km ?? null,
  }));
  if (query.trim()) {
    list = forgivingFilter(list, query, (v) => [v.name, v.locality, v.category_name, v.city, v.description]);
  }
  const tile = EXPLORE_SPORTS_TILES.find((t) => t.id === f.sport);
  if (tile && tile.id !== "all") {
    list = list.filter((v) => v.category_slug === tile.categorySlug);
    if (tile.searchHint) {
      const hint = tile.searchHint.toLowerCase();
      const hinted = list.filter((v) => `${v.name} ${v.description} ${v.category_name}`.toLowerCase().includes(hint));
      if (hinted.length > 0) list = hinted;
    }
  }
  if (f.locality !== "All Cities" && !f.coords) {
    const loc = f.locality.toLowerCase().split(",")[0].trim();
    list = list.filter((v) => v.locality.toLowerCase().includes(loc) || v.city.toLowerCase().includes(loc));
  }
  if (f.mode !== "ALL") list = list.filter((v) => v.booking_mode === f.mode);
  list = list.filter((v) => v.starting_price <= f.maxPrice && v.average_rating >= f.minRating);
  if (f.coords) list = list.filter((v) => (v.distance_km ?? 999) <= f.radiusKm);
  return list;
}

function sortVenues(list: VenueWithDistance[], sort: SortKey) {
  const out = [...list];
  switch (sort) {
    case "nearest":
      return out.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
    case "price_asc":
      return out.sort((a, b) => a.starting_price - b.starting_price);
    case "price_desc":
      return out.sort((a, b) => b.starting_price - a.starting_price);
    case "rating_desc":
      return out.sort((a, b) => b.average_rating - a.average_rating);
    case "recent":
      return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    default:
      return out.sort((a, b) => b.total_bookings - a.total_bookings);
  }
}

function countActive(f: Filters) {
  return (
    (f.sport !== "all" ? 1 : 0) +
    (f.locality !== "All Cities" && !f.coords ? 1 : 0) +
    (f.maxPrice !== ANY_PRICE ? 1 : 0) +
    (f.minRating > 0 ? 1 : 0) +
    (f.mode !== "ALL" ? 1 : 0) +
    (f.coords ? 1 : 0)
  );
}

interface ExploreClientProps {
  initialVenues: VenueSummary[];
  categories: Category[];
  initialQuery?: string;
  initialFilters?: Partial<Filters>;
  initialSort?: SortKey;
}

export function ExploreClient({
  initialVenues,
  categories,
  initialQuery = "",
  initialFilters,
  initialSort = "popular",
}: ExploreClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<Filters>({ ...DEFAULT_FILTERS, ...initialFilters });
  const [sort, setSort] = useState<SortKey>(initialSort);
  // The Filters sheet edits a draft; "Show N venues" applies it, closing discards it.
  const [draft, setDraft] = useState<Filters>(filters);
  const [view, setView] = useState<"list" | "map">("list");
  const [sheet, setSheet] = useState<SheetKey>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  // Keep search, filters and sort in the URL (so Back and refresh land on the same list) and
  // in a cookie for this visit only (so opening Explore again from the bottom bar keeps them).
  // The cookie has no expiry: closing the browser, signing in or signing out starts fresh.
  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (query.trim()) p.set("q", query.trim());
      if (filters.sport !== "all") p.set("sport", filters.sport);
      if (filters.locality !== "All Cities") p.set("locality", filters.locality);
      if (filters.maxPrice !== ANY_PRICE) p.set("price", String(filters.maxPrice));
      if (filters.minRating > 0) p.set("rating", String(filters.minRating));
      if (filters.mode !== "ALL") p.set("mode", filters.mode);
      if (filters.coords) {
        p.set("lat", filters.coords.lat.toFixed(4));
        p.set("lng", filters.coords.lng.toFixed(4));
        p.set("radiusKm", String(filters.radiusKm));
      }
      if (sort !== "popular") p.set("sort", sort);
      const next = p.toString();
      if (next !== window.location.search.replace(/^\?/, "")) {
        window.history.replaceState(window.history.state, "", next ? `?${next}` : window.location.pathname);
      }
      document.cookie = `pp-explore=${encodeURIComponent(next)}; path=/; samesite=lax`;
    }, 300);
    return () => clearTimeout(t);
  }, [query, filters, sort]);

  function openFilters() {
    setDraft(filters);
    setSheet("filters");
  }
  const closeSheet = () => setSheet(null);

  function detectGps(onDone?: (c: { lat: number; lng: number }) => void) {
    if (!navigator.geolocation) {
      setGpsError("Location isn't available in this browser. Pick an area instead.");
      return;
    }
    setGpsError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setLocating(false);
        saveLocation({ ...c, label: "Your current location", source: "gps" });
        if (onDone) onDone(c);
        else setFilters((f) => ({ ...f, coords: c }));
      },
      () => {
        setLocating(false);
        setGpsError("Location is turned off for PlayPort. Pick an area in Filters instead.");
      },
      { timeout: 8000 },
    );
  }

  const filteredVenues = useMemo(
    () => sortVenues(applyFilters(initialVenues, filters, query), sort),
    [initialVenues, filters, query, sort],
  );
  // Cards glide to their new spots when filters, search or sort change.
  const reflowRef = useReflow<HTMLDivElement>(filteredVenues.map((v) => v.id).join(","));
  const draftCount = useMemo(() => applyFilters(initialVenues, draft, query).length, [initialVenues, draft, query]);
  /** How many venues the draft would show with one field changed. */
  const countIf = (patch: Partial<Filters>) => applyFilters(initialVenues, { ...draft, ...patch }, query).length;

  const correction = useMemo(() => {
    if (!query.trim()) return null;
    return suggestCorrection(query, [
      ...categories.map((c) => c.name),
      ...EXPLORE_SPORTS_TILES.map((t) => t.label),
      ...CHENNAI_LOCALITIES.map((l) => l.name.split(",")[0]),
      ...initialVenues.map((v) => v.name),
    ]);
  }, [query, categories, initialVenues]);

  // One swipe row per sport, in the category display order.
  const groups = useMemo(() => {
    const order = new Map(categories.map((c, i) => [c.slug, i]));
    const bySlug = new Map<string, { slug: string; name: string; venues: VenueSummary[] }>();
    for (const v of filteredVenues) {
      const g = bySlug.get(v.category_slug) ?? { slug: v.category_slug, name: v.category_name, venues: [] };
      g.venues.push(v);
      bySlug.set(v.category_slug, g);
    }
    return [...bySlug.values()].sort((a, b) => (order.get(a.slug) ?? 99) - (order.get(b.slug) ?? 99));
  }, [filteredVenues, categories]);

  const activeCount = countActive(filters);
  const sortOption = SORT_OPTIONS.find((o) => o.key === sort) ?? SORT_OPTIONS[0];
  const sportTile = EXPLORE_SPORTS_TILES.find((t) => t.id === filters.sport);

  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const clearAll = () => {
    setFilters(DEFAULT_FILTERS);
    setQuery("");
  };

  /** Active filters as removable chips: the × clears just that one. */
  const activeChips = [
    filters.sport !== "all" && sportTile && { key: "sport", label: sportTile.label, clear: () => set({ sport: "all" }) },
    filters.locality !== "All Cities" && !filters.coords && {
      key: "area",
      label: filters.locality.split(",")[0],
      clear: () => set({ locality: "All Cities" }),
    },
    filters.maxPrice !== ANY_PRICE && { key: "price", label: `Under ₹${filters.maxPrice.toLocaleString("en-IN")}`, clear: () => set({ maxPrice: ANY_PRICE }) },
    filters.minRating > 0 && { key: "rating", label: `${filters.minRating}+ rating`, clear: () => set({ minRating: 0 }) },
    filters.mode !== "ALL" && {
      key: "mode",
      label: filters.mode === "INSTANT" ? "Instant confirm" : "Owner approval",
      clear: () => set({ mode: "ALL" }),
    },
    filters.coords && { key: "near", label: `Within ${filters.radiusKm} km`, clear: () => set({ coords: null }) },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  const mapCenter = filters.coords ?? { lat: 13.025, lng: 80.22 };
  const mapMarkers = useMemo(
    () =>
      filteredVenues.map((v) => ({
        id: v.id,
        title: v.name,
        subtitle: `${v.locality} · ${v.category_name}`,
        latitude: v.latitude,
        longitude: v.longitude,
        priceLabel: `₹${v.starting_price}`,
        href: `/venues/${v.slug}`,
      })),
    [filteredVenues],
  );
  const mapNode = (heightClass: string) => (
    <MapView centerLat={mapCenter.lat} centerLng={mapCenter.lng} zoom={11} heightClass={heightClass} markers={mapMarkers} />
  );

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 pt-3 pb-8 sm:px-6">
      <h1 className="sr-only">Explore</h1>

      {/* Search opens its own screen with recent and popular searches. */}
      <div className="relative">
        <Link
          href={`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`}
          className="flex h-12 items-center gap-2.5 rounded-full bg-zinc-100 px-4 pr-12 text-sm font-medium active:scale-[0.99] transition-transform"
        >
          <Search className="h-5 w-5 shrink-0 text-zinc-600" />
          {query.trim() ? (
            <span className="truncate text-black">{query.trim()}</span>
          ) : (
            <span className="truncate text-zinc-600">Search arena, sport or area</span>
          )}
        </Link>
        {query.trim() && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-zinc-300/70 text-black cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Filter bar under the search: Sort, Filters, Map/List, then the active filters. */}
      <div className="sticky-under-header sticky z-30 -mx-4 border-b border-black/5 bg-background/90 px-4 pt-2 pb-2.5 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="-mx-4 flex items-center gap-2 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:px-6">
          <Chip selected={sort !== "popular"} onClick={() => setSheet("sort")}>
            <ArrowDownUp className="h-4 w-4" />
            {/* Phones show just "Sort" until a sort is picked, so Sort, Filters and Map fit on one line. */}
            {sort === "popular" ? (
              <>
                <span className="sm:hidden">Sort</span>
                <span className="hidden sm:inline">Sort: {sortOption.short}</span>
              </>
            ) : (
              sortOption.short
            )}
            <ChevronDown className="h-4 w-4" />
          </Chip>
          <Chip selected={activeCount > 0} onClick={openFilters}>
            <SlidersHorizontal className="lift-go h-4 w-4" /> Filters
            {activeCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-brand">
                {activeCount}
              </span>
            )}
          </Chip>
          <span className="lg:hidden">
            <Chip selected={view === "map"} onClick={() => setView(view === "map" ? "list" : "map")}>
              {view === "map" ? <LayoutList className="h-4 w-4" /> : <MapIcon className="h-4 w-4" />}
              {view === "map" ? "List" : "Map"}
            </Chip>
          </span>
          <span className="mx-0.5 h-6 w-px shrink-0 bg-black/10" aria-hidden />
          {/* Quick filters not in use yet: tapping one adds it. */}
          {filters.mode === "ALL" && (
            <Chip selected={false} onClick={() => set({ mode: "INSTANT" })}>
              <ShieldCheck className="h-4 w-4 text-brand" /> Instant confirm
            </Chip>
          )}
          {!filters.coords && (
            <Chip selected={false} onClick={() => detectGps()}>
              <LocateFixed className={`h-4 w-4 ${locating ? "animate-pulse text-brand" : ""}`} />
              {locating ? "Finding you…" : "Near me"}
            </Chip>
          )}
        </div>
      </div>

      {/* Every filter in use, each with its own × (Clear all removes them together). */}
      {activeChips.length > 0 && (
        <ul aria-label="Filters in use" className="flex flex-wrap items-center gap-2">
          {activeChips.map((chip) => (
            <li
              key={chip.key}
              className="animate-chip-in inline-flex h-9 items-center gap-0.5 rounded-full bg-brand pr-1 pl-3.5 text-[13px] font-semibold text-white"
            >
              {chip.label}
              <button
                type="button"
                onClick={chip.clear}
                aria-label={`Remove ${chip.label} filter`}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white/20 active:scale-90 transition-transform cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
          {/* Clear all sits at the end of the chips, so it doesn't add a row of its own. */}
          {!query.trim() && (
            <li className="ml-auto">
              <button type="button" onClick={clearAll} className="h-9 px-1 text-sm font-semibold text-brand cursor-pointer">
                Clear all
              </button>
            </li>
          )}
        </ul>
      )}

      {/* What the list shows, said plainly (no count, just what you searched). */}
      {query.trim() && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1" aria-live="polite">
          <p className="min-w-0 text-sm text-black">
            {query.trim() && (
              <>
                Results for <span className="font-bold">&ldquo;{correction ?? query.trim()}&rdquo;</span>
              </>
            )}
            {correction && (
              <span className="block text-xs text-zinc-600">
                You searched for &ldquo;{query.trim()}&rdquo;. We fixed the spelling.
              </span>
            )}
          </p>
          <button type="button" onClick={clearAll} className="ml-auto h-9 text-sm font-semibold text-brand cursor-pointer">
            Clear all
          </button>
        </div>
      )}

      {gpsError && (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl bg-brand-tint px-3 py-2 text-xs font-medium text-black">
          <span className="min-w-0 flex-1">{gpsError}</span>
          <button
            type="button"
            onClick={() => {
              setGpsError(null);
              openFilters();
            }}
            className="h-8 rounded-full bg-brand px-3 font-bold text-white cursor-pointer"
          >
            Pick an area
          </button>
        </div>
      )}

      {/* Results */}
      <div className="lg:grid lg:grid-cols-12 lg:gap-6">
        <div className={`lg:col-span-7 ${view === "map" ? "hidden lg:block" : ""}`}>
          {filteredVenues.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-black/15 bg-white p-6 text-center sm:p-8">
              <Search className="mx-auto h-8 w-8 text-brand" />
              <h2 className="mt-3 text-lg font-bold text-black">
                {query.trim() ? `No arenas for “${query.trim()}” yet` : "No arenas match all these filters"}
              </h2>
              <p className="prose-width mx-auto mt-1 text-sm text-zinc-600">
                {query.trim()
                  ? "Arenas show up here when their name, sport or area matches. Try a sport like turf or an area like Velachery."
                  : "Each filter narrows the list. Remove one with its × to see more arenas."}
              </p>
              {activeChips.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {activeChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.clear}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-brand bg-brand-tint px-3.5 text-sm font-semibold text-black cursor-pointer"
                    >
                      {chip.label} <X className="h-4 w-4" />
                      <span className="sr-only">Remove this filter</span>
                    </button>
                  ))}
                </div>
              )}
              <Button type="button" variant="accent" className="mt-5 h-11 px-6" onClick={clearAll}>
                Show all arenas
              </Button>
            </div>
          ) : (
            <div ref={reflowRef} className="space-y-6">
              {groups.map((group) => (
                <section key={group.slug} data-reflow={`group-${group.slug}`} className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-black">
                      {group.name}
                    </h2>
                    {filters.sport === "all" && group.venues.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          set({ sport: EXPLORE_SPORTS_TILES.find((t) => t.categorySlug === group.slug && !t.searchHint)?.id ?? "all" })
                        }
                        className="inline-flex items-center gap-0.5 text-sm font-bold text-black hover:underline cursor-pointer"
                      >
                        See all <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto no-scrollbar px-4 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
                    {group.venues.map((venue) => (
                      <div key={venue.id} data-reflow={venue.id} className="w-[82%] max-w-[320px] shrink-0 snap-start sm:w-[46%] lg:w-[300px]">
                        <VenueCard venue={venue} />
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Map: full view on phones when picked; always beside the list on desktop */}
        <div className={`lg:col-span-5 ${view === "map" ? "" : "hidden lg:block"}`}>
          <div className="lg:sticky lg:top-24">
            <div className="lg:hidden">{view === "map" && mapNode("h-[calc(100dvh-20rem)] min-h-[380px]")}</div>
            <div className="hidden lg:block">{mapNode("h-[560px]")}</div>
          </div>
        </div>
      </div>

      {/* Sort */}
      <BottomSheet open={sheet === "sort"} onClose={closeSheet} title="Sort by">
        <div role="radiogroup" aria-label="Sort by" className="flex flex-col gap-4 pt-2 pb-3">
          {SORT_OPTIONS.map((o) => {
            const on = sort === o.key;
            return (
              <button
                key={o.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setSort(o.key);
                  if (o.key === "nearest" && !filters.coords) detectGps();
                  closeSheet();
                }}
                className="flex min-h-11 items-center gap-4 text-left text-base font-semibold text-black cursor-pointer"
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                    on ? "border-brand" : "border-black/20"
                  }`}
                >
                  {on && <span className="h-3 w-3 rounded-full bg-brand" />}
                </span>
                {o.label}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Filters: changes are a draft until "Show N arenas" */}
      <BottomSheet
        open={sheet === "filters"}
        onClose={closeSheet}
        title="Filters"
        footer={
          <div className="flex gap-3">
            <Button type="button" variant="outline" className="h-12 flex-1" onClick={() => setDraft(DEFAULT_FILTERS)}>
              Clear filters
            </Button>
            <Button
              type="button"
              variant="accent"
              className="h-12 flex-[2]"
              onClick={() => {
                setFilters(draft);
                closeSheet();
              }}
            >
              {draftCount === 0 ? "No arenas match" : `Show ${draftCount} ${draftCount === 1 ? "arena" : "arenas"}`}
            </Button>
          </div>
        }
      >
        <div className="space-y-6 py-1">
          <FilterGroup title="Sport">
            {EXPLORE_SPORTS_TILES.map((t) => (
              <CountChip key={t.id} selected={draft.sport === t.id} count={countIf({ sport: t.id })} onClick={() => setDraft({ ...draft, sport: t.id })}>
                {t.id === "all" ? "All sports" : t.label}
              </CountChip>
            ))}
          </FilterGroup>

          <FilterGroup title="Price per hour">
            {PRICE_OPTIONS.map((o) => (
              <CountChip key={o.value} selected={draft.maxPrice === o.value} count={countIf({ maxPrice: o.value })} onClick={() => setDraft({ ...draft, maxPrice: o.value })}>
                {o.label}
              </CountChip>
            ))}
          </FilterGroup>

          <FilterGroup title="Rating">
            {RATING_OPTIONS.map((r) => (
              <CountChip key={r} selected={draft.minRating === r} count={countIf({ minRating: r })} onClick={() => setDraft({ ...draft, minRating: r })}>
                {r === 0 ? (
                  "Any rating"
                ) : (
                  <>
                    {r}+ <Star className="h-3.5 w-3.5 fill-brand text-brand" />
                  </>
                )}
              </CountChip>
            ))}
          </FilterGroup>

          <FilterGroup title="Booking">
            {BOOKING_MODES.map((m) => (
              <CountChip key={m.key} selected={draft.mode === m.key} count={countIf({ mode: m.key })} onClick={() => setDraft({ ...draft, mode: m.key })}>
                {m.key === "INSTANT" && <ShieldCheck className="h-3.5 w-3.5 text-brand" />}
                {m.label}
              </CountChip>
            ))}
          </FilterGroup>

          <FilterGroup title="Area">
            {CHENNAI_LOCALITIES.map((l) => (
              <CountChip
                key={l.name}
                selected={draft.locality === l.name && !draft.coords}
                count={countIf({ locality: l.name, coords: null })}
                onClick={() => setDraft({ ...draft, locality: l.name, coords: null })}
              >
                {l.name === "All Cities" ? "All areas" : l.name.replace(", Chennai", "")}
              </CountChip>
            ))}
          </FilterGroup>

          <FilterGroup title="Distance" hint={draft.coords ? undefined : "Needs your location. We only use it to sort arenas by distance."}>
            {draft.coords ? (
              DISTANCE_OPTIONS_KM.map((d) => (
                <CountChip key={d} selected={draft.radiusKm === d} count={countIf({ radiusKm: d })} onClick={() => setDraft({ ...draft, radiusKm: d })}>
                  Within {d} km
                </CountChip>
              ))
            ) : (
              <Button type="button" variant="outline" loading={locating} onClick={() => detectGps((c) => setDraft((d) => ({ ...d, coords: c })))}>
                {!locating && <LocateFixed className="h-4 w-4" />}
                {locating ? "Finding you…" : "Use my location"}
              </Button>
            )}
          </FilterGroup>
        </div>
      </BottomSheet>
    </div>
  );
}

function CountChip({
  selected,
  count,
  onClick,
  children,
}: {
  selected: boolean;
  count: number;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Chip selected={selected} onClick={onClick}>
      {children}
      <span className={`tabular-nums text-xs font-medium ${selected ? "opacity-80" : count === 0 ? "text-zinc-400" : "text-zinc-500"}`}>
        {count}
      </span>
    </Chip>
  );
}

function FilterGroup({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-sm font-bold text-black">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
      {/* 16px between items, 24px between groups. */}
      <div className="mt-3 flex flex-wrap gap-4">{children}</div>
    </section>
  );
}
