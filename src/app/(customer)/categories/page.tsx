import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { getCategories } from "@/services/venue.service";

export const metadata = { title: "Sports" };

export default async function CategoriesPage() {
  const { categories } = await getCategories();

  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 pt-5 pb-8 sm:px-6">
      <div className="flex items-center gap-2">
        <Link
          href="/explore"
          aria-label="Back to Explore"
          className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-zinc-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold text-black">All categories</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        <CategoryBox
          href="/explore"
          name="All sports"
          imageUrl="/images/athletes/runner-sprint.jpg"
        />
        {categories.map((cat) => (
          <CategoryBox
            key={cat.slug}
            href={`/explore?category=${cat.slug}`}
            name={cat.name}
            imageUrl={cat.image_url ?? "/images/athletes/football-kick.jpg"}
            count={cat.venue_count}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryBox({
  href,
  name,
  imageUrl,
  count,
}: {
  href: string;
  name: string;
  imageUrl: string;
  count?: number;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white text-black hover:border-black/25"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-100">
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes="(max-width: 640px) 50vw, 240px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="px-3 py-2.5">
        <span className="block truncate text-sm font-bold">{name}</span>
        {typeof count === "number" && (
          <span className="block text-[13px] text-zinc-500 tabular-nums">
            {count} {count === 1 ? "venue" : "venues"}
          </span>
        )}
      </div>
    </Link>
  );
}
