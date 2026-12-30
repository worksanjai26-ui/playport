/** Explore's filter model, shared by the server page and the client screen. */

export interface SportTile {
  id: string;
  label: string;
  categorySlug: string;
  searchHint?: string;
  imageUrl: string;
}

export const EXPLORE_SPORTS_TILES: SportTile[] = [
  { id: "all", label: "All Sports", categorySlug: "", imageUrl: "/images/athletes/runner-sprint.jpg" },
  { id: "turf", label: "Turf", categorySlug: "turf", imageUrl: "/images/athletes/turf-night.jpg" },
  { id: "football", label: "Football", categorySlug: "turf", searchHint: "Football", imageUrl: "/images/athletes/football-kick.jpg" },
  { id: "cricket", label: "Cricket", categorySlug: "turf", searchHint: "Cricket", imageUrl: "/images/athletes/turf-night.jpg" },
  { id: "badminton", label: "Badminton", categorySlug: "badminton", imageUrl: "/images/athletes/badminton-smash.jpg" },
  { id: "tennis", label: "Tennis", categorySlug: "tennis", imageUrl: "/images/athletes/tennis-action.jpg" },
  { id: "basketball", label: "Basketball", categorySlug: "other", searchHint: "Basketball", imageUrl: "/images/athletes/other-arena.jpg" },
  { id: "swimming", label: "Swimming", categorySlug: "swimming", imageUrl: "/images/athletes/swimmer-dive.jpg" },
  { id: "volleyball", label: "Volleyball", categorySlug: "turf", searchHint: "Volleyball", imageUrl: "/images/athletes/turf-night.jpg" },
  { id: "table-tennis", label: "Table Tennis", categorySlug: "other", searchHint: "Table Tennis", imageUrl: "/images/athletes/other-arena.jpg" },
  { id: "pickleball", label: "Pickleball", categorySlug: "tennis", searchHint: "Pickleball", imageUrl: "/images/athletes/tennis-action.jpg" },
  { id: "gaming", label: "Gaming", categorySlug: "gaming", imageUrl: "/images/athletes/gaming-arena.jpg" },
  { id: "gym", label: "Gym & Fitness", categorySlug: "gym", imageUrl: "/images/athletes/gym-strength.jpg" },
  { id: "bowling", label: "Bowling", categorySlug: "bowling", imageUrl: "/images/athletes/bowling-alley.jpg" },
  { id: "other", label: "Other Entertainment", categorySlug: "other", imageUrl: "/images/athletes/other-arena.jpg" },
];

/** The Explore sport for a category, or "all" when Explore has no filter for it. */
export function sportForCategory(slug: string): string {
  return EXPLORE_SPORTS_TILES.find((t) => t.categorySlug === slug && !t.searchHint)?.id ?? "all";
}

export type SortKey = "popular" | "price_asc" | "price_desc" | "rating_desc" | "nearest" | "recent";
export const SORT_KEYS: SortKey[] = ["popular", "price_asc", "price_desc", "rating_desc", "nearest", "recent"];
export type BookingMode = "ALL" | "INSTANT" | "APPROVAL_REQUIRED";
export const ANY_PRICE = 2500;

/** Everything the Filters sheet controls. Sort and the search text live apart. */
export type Filters = {
  sport: string; // EXPLORE_SPORTS_TILES id
  locality: string;
  maxPrice: number;
  minRating: number;
  mode: BookingMode;
  coords: { lat: number; lng: number } | null;
  radiusKm: number;
};

export const DEFAULT_FILTERS: Filters = {
  sport: "all",
  locality: "All Cities",
  maxPrice: ANY_PRICE,
  minRating: 0,
  mode: "ALL",
  coords: null,
  radiusKm: 25,
};

/** Explore's search, filters and sort, read from its address (or from the cookie, which holds the same text). */
export function readExplore(params: URLSearchParams): { query: string; filters: Filters; sort: SortKey } {
  const num = (k: string) => {
    const v = params.get(k);
    return v !== null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : undefined;
  };
  // Older links use ?category=<slug>; map it onto the matching sport.
  const sport = params.get("sport");
  const category = params.get("category");
  const mode = params.get("mode");
  const sort = params.get("sort") as SortKey;
  const lat = num("lat");
  const lng = num("lng");
  return {
    query: params.get("q") ?? "",
    filters: {
      sport: sport && EXPLORE_SPORTS_TILES.some((t) => t.id === sport) ? sport : category ? sportForCategory(category) : "all",
      locality: params.get("locality") ?? "All Cities",
      maxPrice: num("price") ?? ANY_PRICE,
      minRating: num("rating") ?? 0,
      mode: mode === "INSTANT" || mode === "APPROVAL_REQUIRED" ? mode : "ALL",
      coords: lat !== undefined && lng !== undefined ? { lat, lng } : null,
      radiusKm: num("radiusKm") ?? 25,
    },
    sort: SORT_KEYS.includes(sort) ? sort : "popular",
  };
}

/** The same, written for the address. Empty when nothing is searched or filtered. */
export function writeExplore(query: string, filters: Filters, sort: SortKey): string {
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
  return p.toString();
}

/** Remembered for this visit only: closing the browser, signing in or signing out starts fresh. */
export function saveExploreMemory(text: string) {
  document.cookie = `pp-explore=${encodeURIComponent(text)}; path=/; samesite=lax`;
}
export function exploreMemory(): string {
  const saved = document.cookie.split("; ").find((c) => c.startsWith("pp-explore="));
  try {
    return saved ? decodeURIComponent(saved.slice("pp-explore=".length)) : "";
  } catch {
    return "";
  }
}

/** Forget the saved Explore search and filters (on sign-in, so each account starts fresh). */
export function clearExploreMemory() {
  document.cookie = "pp-explore=; path=/; max-age=0";
}
