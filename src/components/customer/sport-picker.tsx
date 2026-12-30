import Link from "next/link";
import { sportForCategory } from "@/lib/explore-filters";
import type { Category, VenueSummary } from "@/types";

/** Sports to tap, each opening Explore already filtered. */
export function SportPicker({ categories, venues }: { categories: Category[]; venues: VenueSummary[] }) {
  // Only sports that have an arena and that Explore can filter by.
  const sports = categories.filter((c) => sportForCategory(c.slug) !== "all" && venues.some((v) => v.category_slug === c.slug));
  if (sports.length === 0) return null;

  return (
    <section aria-label="Pick a sport">
      <div className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:px-6">
        {sports.map((cat) => (
          <Link
            key={cat.slug}
            href={`/explore?sport=${sportForCategory(cat.slug)}`}
            transitionTypes={["swap"]}
            className="flex h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-medium text-black active:bg-zinc-200"
          >
            {cat.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
