import { cookies } from "next/headers";
import { ExploreClient } from "@/components/customer/explore-client";
import { readExplore } from "@/lib/explore-filters";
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

  const text = Object.entries(params).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []));
  const { query: q, filters: initialFilters, sort } = readExplore(new URLSearchParams(text));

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
