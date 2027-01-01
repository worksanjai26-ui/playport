"use client";

import { useMemo, useState } from "react";
import { LocateFixed, ShieldCheck, SlidersHorizontal, Star } from "lucide-react";
import { BottomSheet, Chip } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { ANY_PRICE, DEFAULT_FILTERS, EXPLORE_SPORTS_TILES, type BookingMode, type Filters } from "@/lib/explore-filters";
import { CHENNAI_LOCALITIES, DISTANCE_OPTIONS_KM, haversineDistanceKm } from "@/lib/location/chennai";
import { requestGpsLocation, saveLocation } from "@/lib/location/saved";
import { forgivingFilter } from "@/lib/search/forgiving";
import type { VenueSummary } from "@/types";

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
export function applyFilters(venues: VenueSummary[], f: Filters, query: string, { strict = false } = {}): VenueWithDistance[] {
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
  if (f.coords) {
    const inRange = list.filter((v) => (v.distance_km ?? 999) <= f.radiusKm);
    // Further away than that from every arena: show them anyway, and the screen says so.
    if (strict || inRange.length > 0) list = inRange;
  }
  return list;
}

/** How many filters are on. */
export function countActive(f: Filters) {
  return (
    (f.sport !== "all" ? 1 : 0) +
    (f.locality !== "All Cities" && !f.coords ? 1 : 0) +
    (f.maxPrice !== ANY_PRICE ? 1 : 0) +
    (f.minRating > 0 ? 1 : 0) +
    (f.mode !== "ALL" ? 1 : 0) +
    (f.coords ? 1 : 0)
  );
}

/** The Filters button: says how many are on. */
export function FilterChip({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <Chip selected={count > 0} onClick={onClick}>
      <SlidersHorizontal className="lift-go h-4 w-4" /> Filters
      {count > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-brand">
          {count}
        </span>
      )}
    </Chip>
  );
}

/** The filters themselves. Changes are a draft until "Show N arenas"; closing discards them. */
export function FilterSheet({
  open,
  venues,
  query = "",
  filters,
  showSport = true,
  onApply,
  onClose,
}: {
  open: boolean;
  venues: VenueSummary[];
  query?: string;
  filters: Filters;
  /** Off where the list is already one sport. */
  showSport?: boolean;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Filters>(filters);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDraft(filters);
      setGpsError(null);
    }
  }

  const draftCount = useMemo(() => applyFilters(venues, draft, query).length, [venues, draft, query]);
  /** How many arenas the draft would show with one field changed. */
  const countIf = (patch: Partial<Filters>) => applyFilters(venues, { ...draft, ...patch }, query, { strict: true }).length;

  function findMe() {
    setGpsError(null);
    setLocating(true);
    requestGpsLocation()
      .then((loc) => {
        saveLocation(loc);
        setDraft((d) => ({ ...d, coords: { lat: loc.lat, lng: loc.lng } }));
      })
      .catch((e: Error) => setGpsError(e.message))
      .finally(() => setLocating(false));
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      wide
      title="Filters"
      footer={
        <div className="flex gap-3 lg:justify-end">
          <Button type="button" variant="outline" className="h-12 flex-1 lg:max-w-48" onClick={() => setDraft(DEFAULT_FILTERS)}>
            Clear filters
          </Button>
          <Button
            type="button"
            variant="accent"
            className="h-12 flex-[2] lg:max-w-72"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            {draftCount === 0 ? "No arenas match" : `Show ${draftCount} ${draftCount === 1 ? "arena" : "arenas"}`}
          </Button>
        </div>
      }
    >
      <div className="grid gap-x-6 gap-y-6 py-1 lg:grid-cols-[auto_1fr] lg:gap-y-5 [@media(min-width:1024px)_and_(max-height:740px)]:gap-y-2 [@media(min-width:1024px)_and_(max-height:740px)]:[&_button]:h-9">
        {showSport && (
          <FilterGroup title="Sport" full>
            {EXPLORE_SPORTS_TILES.map((t) => (
              <CountChip key={t.id} selected={draft.sport === t.id} count={countIf({ sport: t.id })} onClick={() => setDraft({ ...draft, sport: t.id })}>
                {t.id === "all" ? "All sports" : t.label}
              </CountChip>
            ))}
          </FilterGroup>
        )}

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
              {m.key === "INSTANT" && <ShieldCheck className="h-3.5 w-3.5 text-zinc-500" />}
              {m.label}
            </CountChip>
          ))}
        </FilterGroup>

        <FilterGroup title="Distance" hint={gpsError ?? (draft.coords ? undefined : "Needs your location. We only use it to sort arenas by distance.")}>
          {draft.coords ? (
            DISTANCE_OPTIONS_KM.map((d) => (
              <CountChip key={d} selected={draft.radiusKm === d} count={countIf({ radiusKm: d })} onClick={() => setDraft({ ...draft, radiusKm: d })}>
                Within {d} km
              </CountChip>
            ))
          ) : (
            <Button type="button" variant="outline" loading={locating} onClick={findMe}>
              {!locating && <LocateFixed className="h-4 w-4" />}
              {locating ? "Finding you…" : "Use my location"}
            </Button>
          )}
        </FilterGroup>

        <FilterGroup title="Area" full>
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
      </div>
    </BottomSheet>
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

function FilterGroup({ title, hint, full = false, children }: { title: string; hint?: string; /** The whole width on laptops, not half. */ full?: boolean; children: React.ReactNode }) {
  return (
    <section className={full ? "lg:col-span-2" : undefined}>
      <h3 className="text-sm font-bold text-black">{title}</h3>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
      {/* 16px between items, 24px between groups. */}
      <div className="mt-3 flex flex-wrap gap-2 lg:mt-2">{children}</div>
    </section>
  );
}
