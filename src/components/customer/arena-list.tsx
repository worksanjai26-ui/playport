"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LocateFixed } from "lucide-react";
import { applyFilters, countActive, FilterChip, FilterSheet } from "@/components/customer/filter-sheet";
import { SortChip, SortSheet } from "@/components/customer/sort-sheet";
import { VenueCard } from "@/components/customer/venue-card";
import { Chip } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { useGeolocation } from "@/hooks/use-geolocation";
import { DEFAULT_FILTERS, readExplore, SORT_KEYS, writeExplore, type Filters, type SortKey } from "@/lib/explore-filters";
import { haversineDistanceKm } from "@/lib/location/chennai";
import { setPlace } from "@/lib/place";
import { sortVenues } from "@/lib/venue-sort";
import type { VenueSummary } from "@/types";

const CHENNAI_CENTRE = { lat: 13.0827, lng: 80.2707 };

/** A "See all" page: every arena of one list, two in a row on phones, with its own sort and filters. */
export function ArenaList({ title, venues, startSort }: { title: string; venues: VenueSummary[]; startSort: SortKey }) {
  const params = useSearchParams();
  const asked = params.get("sort") as SortKey;
  const [sort, setSort] = useState<SortKey>(SORT_KEYS.includes(asked) ? asked : startSort);
  const [filters, setFilters] = useState<Filters>(() => readExplore(new URLSearchParams(params)).filters);
  const [sheet, setSheet] = useState<"sort" | "filters" | null>(null);
  const { coords: found, error, loading, requestLocation } = useGeolocation();

  const coords = filters.coords ?? found;
  /** One sport already? Then there is no sport to pick. */
  const manySports = useMemo(() => new Set(venues.map((v) => v.category_slug)).size > 1, [venues]);

  // Kept in the address, so coming back from an arena shows the same list.
  useEffect(() => {
    const kept = new URLSearchParams(writeExplore("", filters, "popular"));
    if (sort !== startSort) kept.set("sort", sort);
    setPlace({}, "replace", kept.size > 0 ? `?${kept}` : window.location.pathname);
  }, [sort, startSort, filters]);

  const shown = useMemo(() => {
    // Distances show only once they are really yours; until then "nearest" goes by central Chennai.
    const from = coords ?? CHENNAI_CENTRE;
    const near = applyFilters(venues, filters, "").map((v) => ({ ...v, distance_km: haversineDistanceKm(from.lat, from.lng, v.latitude, v.longitude) }));
    const sorted = sortVenues(near, sort);
    return coords ? sorted : sorted.map((v) => ({ ...v, distance_km: null }));
  }, [venues, coords, sort, filters]);

  function applyPicked(next: Filters) {
    setFilters(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function pick(next: SortKey) {
    setSort(next);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (next === "nearest" && !coords) requestLocation();
  }

  return (
    <div className="beside-back mx-auto max-w-7xl px-4 pt-1 pb-8 sm:px-6 lg:pt-6">
      <h1 className="sr-only mb-3 text-2xl font-bold text-black lg:not-sr-only lg:mb-0">{title}</h1>
      <div className="sticky-under-header sticky z-[41] -mx-4 flex items-center gap-2 px-4 pt-1.5 pb-3 sm:-mx-6 sm:px-6 lg:pt-4">
        <SortChip sort={sort} onClick={() => setSheet("sort")} />
        <FilterChip count={countActive(filters)} onClick={() => setSheet("filters")} />
        {!coords && sort === "nearest" && (
          <Chip selected={false} onClick={requestLocation}>
            <LocateFixed className={`h-4 w-4 ${loading ? "animate-pulse text-brand" : ""}`} />
            {loading ? "Finding you…" : "Use my location"}
          </Chip>
        )}
      </div>
      {error && sort === "nearest" && (
        <p role="alert" className="mb-3 rounded-xl bg-brand-tint px-3 py-2 text-[13px] font-medium text-black">
          {error} Until then, arenas are sorted from central Chennai.
        </p>
      )}
      {shown.length === 0 && countActive(filters) > 0 ? (
        <div className="rounded-2xl border border-black/10 bg-white p-8 text-center">
          <p className="text-sm text-zinc-600">No arenas here match your filters.</p>
          <Button type="button" variant="outline" className="mt-4 h-11" onClick={() => applyPicked(DEFAULT_FILTERS)}>
            Clear filters
          </Button>
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-zinc-600">No arenas here right now. Check back soon.</p>
      ) : (
        // A new sort draws the whole list again from the top, so you can see it changed.
        <ul key={`${sort} ${JSON.stringify(filters)}`} className="fresh-list grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {shown.map((v) => (
            <li key={v.id} className="min-w-0">
              <VenueCard venue={v} compact />
            </li>
          ))}
        </ul>
      )}
      <SortSheet open={sheet === "sort"} sort={sort} onPick={pick} onClose={() => setSheet(null)} />
      <FilterSheet open={sheet === "filters"} venues={venues} filters={filters} showSport={manySports} onApply={applyPicked} onClose={() => setSheet(null)} />
    </div>
  );
}
