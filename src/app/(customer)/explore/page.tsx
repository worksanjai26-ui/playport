import { cookies } from "next/headers";
import { ExploreClient } from "@/components/customer/explore-client";
import { ANY_PRICE, EXPLORE_SPORTS_TILES, SORT_KEYS, type Filters, type SortKey } from "@/lib/explore-filters";
import { getCategories, searchVenues } from "@/services/venue.service";

export const metadata = { title: "Explore arenas" };

type Params = Record<string, string | string[] | undefined>;

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Params> }) {
  let params: Params = await searchParams;

  // Opened bare (bottom bar, Home): bring back the last search and filters.
  if (Object.keys(params).length === 0) {
    const saved = (await cookies()).get("pp-explore")?.value;
    if (saved) params = Object.fromEntries(new URLSearchParams(decodeURIComponent(saved)));
  }

  const str = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  const num = (k: string) => {
    const n = Number(str(k));
    return str(k) !== undefined && Number.isFinite(n) ? n : undefined;
  };

  // Older links use ?category=<slug>; map it onto the matching sport.
  const category = str("category");
  const sport =
    str("sport") && EXPLORE_SPORTS_TILES.some((t) => t.id === str("sport"))
      ? str("sport")!
      : category
        ? EXPLORE_SPORTS_TILES.find((t) => t.categorySlug === category && !t.searchHint)?.id ?? "all"
        : "all";

  const lat = num("lat");
  const lng = num("lng");
  const mode = str("mode");
  const initialFilters: Partial<Filters> = {
    sport,
    locality: str("locality") ?? "All Cities",
    maxPrice: num("price") ?? ANY_PRICE,
    minRating: num("rating") ?? 0,
    mode: mode === "INSTANT" || mode === "APPROVAL_REQUIRED" ? mode : "ALL",
    coords: lat !== undefined && lng !== undefined ? { lat, lng } : null,
    radiusKm: num("radiusKm") ?? 25,
  };
  const sortParam = str("sort");
  const sort: SortKey = sortParam && (SORT_KEYS as string[]).includes(sortParam) ? (sortParam as SortKey) : "popular";
  const q = str("q") ?? "";

  const [{ categories }, { venues }] = await Promise.all([getCategories(), searchVenues({})]);

  return (
    <ExploreClient
      key={JSON.stringify({ q, initialFilters, sort })}
      initialVenues={venues}
      categories={categories}
      initialQuery={q}
      initialFilters={initialFilters}
      initialSort={sort}
    />
  );
}
