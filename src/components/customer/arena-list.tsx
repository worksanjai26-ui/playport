"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LocateFixed } from "lucide-react";
import { SortChip, SortSheet } from "@/components/customer/sort-sheet";
import { VenueCard } from "@/components/customer/venue-card";
import { Chip } from "@/components/ui/bottom-sheet";
import { useGeolocation } from "@/hooks/use-geolocation";
import { SORT_KEYS, type SortKey } from "@/lib/explore-filters";
import { haversineDistanceKm } from "@/lib/location/chennai";
import { setPlace } from "@/lib/place";
import { sortVenues } from "@/lib/venue-sort";
import type { VenueSummary } from "@/types";

const CHENNAI_CENTRE = { lat: 13.0827, lng: 80.2707 };

/** A "See all" page: every arena of one list, two in a row on phones, with its own sort. */
export function ArenaList({ title, venues, startSort }: { title: string; venues: VenueSummary[]; startSort: SortKey }) {
  const asked = useSearchParams().get("sort") as SortKey;
  const [sort, setSort] = useState<SortKey>(SORT_KEYS.includes(asked) ? asked : startSort);
  const [sorting, setSorting] = useState(false);
  const { coords, error, loading, requestLocation } = useGeolocation();

  // Kept in the address, so coming back from an arena shows the same order.
  useEffect(() => {
    setPlace({}, "replace", sort === startSort ? window.location.pathname : `?sort=${sort}`);
  }, [sort, startSort]);

  const shown = useMemo(() => {
    // Distances show only once they are really yours; until then "nearest" goes by central Chennai.
    const from = coords ?? CHENNAI_CENTRE;
    const near = venues.map((v) => ({ ...v, distance_km: haversineDistanceKm(from.lat, from.lng, v.latitude, v.longitude) }));
    const sorted = sortVenues(near, sort);
    return coords ? sorted : sorted.map((v) => ({ ...v, distance_km: null }));
  }, [venues, coords, sort]);

  function pick(next: SortKey) {
    setSort(next);
    window.scrollTo({ top: 0, behavior: "instant" });
    if (next === "nearest" && !coords) requestLocation();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-1 pb-8 sm:px-6 lg:pt-6">
      <h1 className="sr-only mb-3 text-2xl font-bold text-black lg:not-sr-only">{title}</h1>
      <div className="sticky-under-header sticky z-30 -mx-4 flex items-center gap-2 bg-background/85 px-4 pt-1.5 pb-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <SortChip sort={sort} onClick={() => setSorting(true)} />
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
      {shown.length === 0 ? (
        <p className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-zinc-600">No arenas here right now. Check back soon.</p>
      ) : (
        // A new sort draws the whole list again from the top, so you can see it changed.
        <ul key={sort} className="fresh-list grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {shown.map((v) => (
            <li key={v.id} className="min-w-0">
              <VenueCard venue={v} compact />
            </li>
          ))}
        </ul>
      )}
      <SortSheet open={sorting} sort={sort} onPick={pick} onClose={() => setSorting(false)} />
    </div>
  );
}
