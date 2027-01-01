import type { SortKey } from "@/lib/explore-filters";
import type { VenueSummary } from "@/types";

/** The sorts on Explore and on every "See all" page. */
export const SORT_OPTIONS: { key: SortKey; label: string; short: string; trend?: "up" | "down" }[] = [
  { key: "popular", label: "Recommended", short: "Recommended" },
  { key: "price_asc", label: "Price: low to high", short: "Price", trend: "up" },
  { key: "price_desc", label: "Price: high to low", short: "Price", trend: "down" },
  { key: "rating_desc", label: "Customer rating", short: "Top rated" },
  { key: "nearest", label: "Nearest first", short: "Nearest" },
  { key: "recent", label: "Newest first", short: "Newest" },
];

export function sortVenues<T extends VenueSummary>(list: T[], sort: SortKey): T[] {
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
