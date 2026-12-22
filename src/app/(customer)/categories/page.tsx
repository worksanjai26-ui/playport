import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { getCategories } from "@/services/venue.service";

export const metadata = { title: "Sports" };

export default async function CategoriesPage() {
  const { categories } = await getCategories();

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 pt-5 pb-8 sm:px-6">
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

      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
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
      className="group flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white text-black hover:border-brand/70"
    >
      <div className="relative h-20 w-full overflow-hidden bg-zinc-100">
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes="(max-width: 640px) 33vw, 160px"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
      </div>
      <div className="px-2.5 py-2">
        <span className="block truncate text-xs font-bold">{name}</span>
        {typeof count === "number" && (
          <span className="block text-[10px] font-medium text-zinc-500 tabular-nums">
            {count} {count === 1 ? "venue" : "venues"}
          </span>
        )}
      </div>
    </Link>
  );
}
