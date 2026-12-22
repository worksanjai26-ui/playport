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
  { id: "gaming", label: "E-sports", categorySlug: "gaming", imageUrl: "/images/athletes/gaming-arena.jpg" },
  { id: "gym", label: "Fitness & Gym", categorySlug: "gym", imageUrl: "/images/athletes/gym-strength.jpg" },
  { id: "bowling", label: "Bowling", categorySlug: "bowling", imageUrl: "/images/athletes/bowling-alley.jpg" },
];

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

/** Forget the saved Explore search and filters (on sign-in, so each account starts fresh). */
export function clearExploreMemory() {
  document.cookie = "pp-explore=; path=/; max-age=0";
}
