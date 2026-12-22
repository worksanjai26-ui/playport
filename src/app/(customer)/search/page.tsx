import { SearchScreen } from "@/components/customer/search-screen";
import { getCategories, searchVenues } from "@/services/venue.service";

export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const [{ categories }, { venues }] = await Promise.all([getCategories(), searchVenues({})]);
  return <SearchScreen initialQuery={q} categories={categories} venues={venues} />;
}
