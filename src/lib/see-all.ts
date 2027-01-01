import type { SortKey } from "@/lib/explore-filters";
import type { Category, VenueSummary } from "@/types";

/** The "See all" pages: every arena, one sport, arenas with an offer, or the closest ones. */
const LISTS: Record<string, { title: string; sort: SortKey; keep: (v: VenueSummary) => boolean }> = {
  all: { title: "All arenas", sort: "popular", keep: () => true },
  offers: { title: "Arenas with offers", sort: "popular", keep: (v) => (v.original_price ?? 0) > v.starting_price },
  nearby: { title: "Close to you", sort: "nearest", keep: () => true },
};

export function seeAllList(slug: string, categories: Category[]) {
  if (Object.hasOwn(LISTS, slug)) return LISTS[slug];
  const sport = categories.find((c) => c.slug === slug);
  return sport ? { title: sport.name, sort: "popular" as SortKey, keep: (v: VenueSummary) => v.category_slug === slug } : null;
}

/** The title in the top bar, known from the address alone: "table-tennis" → "Table tennis". */
export function seeAllTitle(slug: string) {
  if (Object.hasOwn(LISTS, slug)) return LISTS[slug].title;
  const words = slug.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
