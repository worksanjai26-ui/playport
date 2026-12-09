import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { TiltCard } from "@/components/customer/tilt-card";
import { ScrollReveal } from "@/components/common/scroll-reveal";
import { getCategories } from "@/services/venue.service";

export default async function CategoriesPage() {
  const { categories } = await getCategories();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <ScrollReveal>
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#FF5500]">
            Curated Disciplines
          </p>
          <h1 className="mt-1 font-display text-4xl font-black uppercase tracking-tight text-[#09090B]">
            Entertainment &amp; Sports Categories
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Each category supports dedicated pricing models including hourly slots, court
            rates, daily or weekly passes, per-person sessions, and per-game bookings.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat, idx) => (
          <ScrollReveal key={cat.slug} delayMs={idx * 65}>
            <TiltCard>
              <Link
                href={`/explore?category=${cat.slug}`}
                className="group block overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs transition-all hover:border-[#FF5500] hover:shadow-lg"
              >
                <div className="relative h-48 w-full bg-[#09090B]">
                  <Image
                    src={cat.image_url ?? "/images/athletes/football-kick.jpg"}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold tracking-tight text-[#09090B]">
                      {cat.name}
                    </h2>
                    <span className="rounded-full bg-[#09090B] px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
                      {cat.venue_count ?? 1} active
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-600">{cat.description}</p>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#FF5500]">
                    Browse {cat.name} <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </div>
                </div>
              </Link>
            </TiltCard>
          </ScrollReveal>
        ))}
      </div>
    </div>
  );
}
