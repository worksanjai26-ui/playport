import { ExploreClient } from "@/components/customer/explore-client";
import { getCategories, searchVenues } from "@/services/venue.service";

export const metadata = { title: "Explore arenas" };

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const category = typeof params.category === "string" ? params.category : "";
  const locality = typeof params.locality === "string" ? params.locality : "All Cities";
  const lat = typeof params.lat === "string" ? Number(params.lat) : undefined;
  const lng = typeof params.lng === "string" ? Number(params.lng) : undefined;
  const radiusKm = typeof params.radiusKm === "string" ? Number(params.radiusKm) : 25;
  const sort =
    typeof params.sort === "string" &&
    ["nearest", "price_asc", "rating_desc", "popular", "recent"].includes(params.sort)
      ? (params.sort as "nearest" | "price_asc" | "rating_desc" | "popular" | "recent")
      : "popular";

  const [{ categories }, { venues }] = await Promise.all([
    getCategories(),
    searchVenues({}),
  ]);

  const filterKey = JSON.stringify({ q, category, locality, lat, lng, radiusKm, sort });

  return (
    <ExploreClient
      key={filterKey}
      initialVenues={venues}
      categories={categories}
      initialCategory={category}
      initialLocality={locality}
      initialQuery={q}
      initialLat={Number.isFinite(lat) ? lat : undefined}
      initialLng={Number.isFinite(lng) ? lng : undefined}
      initialRadiusKm={Number.isFinite(radiusKm) ? radiusKm : 25}
      initialSort={sort}
    />
  );
}
