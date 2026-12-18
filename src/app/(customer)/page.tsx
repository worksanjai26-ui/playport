import Link from "next/link";
import Image from "next/image";
import { MapPin, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VenueCard } from "@/components/customer/venue-card";
import { HeroRealAthleteStage } from "@/components/common/hero-real-athlete-stage";
import { TiltCard } from "@/components/customer/tilt-card";
import { ScrollReveal } from "@/components/common/scroll-reveal";
import { HomepageIntro } from "@/components/customer/homepage-intro";
import { HomeFeedHub } from "@/components/customer/home-screen";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getHomeFeedItems } from "@/services/social.service";
import { getCategories, searchVenues } from "@/services/venue.service";

export default async function CustomerHomePage() {
  const authUser = await getAuthenticatedUser();
  const [{ categories }, { venues }, { items: feedItems }] = await Promise.all([
    getCategories(),
    searchVenues({ sort: "popular" }),
    getHomeFeedItems(authUser?.userId),
  ]);

  const popularVenues = venues.slice(0, 4);
  const nearbyVelachery = venues.filter((v) =>
    ["Velachery", "Adyar", "Guindy", "OMR"].includes(v.locality)
  );
  const trendingVenues = [...venues]
    .sort((a, b) => b.average_rating - a.average_rating)
    .slice(0, 4);
  const recentlyAdded = [...venues]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 4);

  return (
    <HomepageIntro>
      <div>
      {/* Full-Viewport Moving Real Human Athlete Photography Stage */}
      <HeroRealAthleteStage>
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3.5 py-1.5 text-xs font-semibold text-zinc-200 backdrop-blur-md">
            <MapPin className="h-3.5 w-3.5 text-[#FF5500]" strokeWidth={1.75} />
            <span>Sports &amp; Entertainment Booking Network</span>
          </div>

          <h1 className="font-display text-5xl font-black uppercase leading-[0.98] tracking-normal sm:text-7xl">
            One port
            <br />
            <span className="text-[#FF5500]">Endless play</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-zinc-200 sm:text-lg">
            Kick off on floodlit football turfs, train in modern strength clubs, dive
            into 25m pools, or smash BWF wooden courts across cities with instant slot
            protection.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link href="/explore">
              <Button variant="accent" size="lg" className="text-sm font-bold px-6">
                Explore Venues
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Button>
            </Link>
            <Link href="/owner/dashboard">
              <Button
                variant="outline"
                size="lg"
                className="border-white/25 bg-black/60 text-white hover:bg-zinc-900 hover:border-white text-sm font-bold px-6 backdrop-blur-md"
              >
                List Your Arena
              </Button>
            </Link>
          </div>

          {/* Quick City & Locality Chips */}
          <div className="pt-2">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              Launch Cities &amp; Active Zones
            </p>
            <div className="flex flex-wrap gap-2">
              {["Chennai", "Velachery", "Anna Nagar", "OMR", "Adyar", "Bengaluru"].map((zone) => (
                <Link
                  key={zone}
                  href={`/explore?locality=${encodeURIComponent(zone)}`}
                  className="rounded-xl border border-white/15 bg-black/60 px-3.5 py-1.5 text-xs font-semibold text-zinc-100 hover:border-[#FF5500] hover:text-white transition-colors backdrop-blur-md"
                >
                  {zone}
                </Link>
              ))}
            </div>
          </div>

          {/* Spacious Spec Cards */}
          <div className="grid grid-cols-2 gap-3 pt-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/15 bg-black/65 p-4 backdrop-blur-md">
              <p className="font-display text-3xl font-black text-white tabular-nums">
                {categories.length}
              </p>
              <p className="mt-0.5 text-xs font-medium text-zinc-300">Disciplines</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/65 p-4 backdrop-blur-md">
              <p className="font-display text-3xl font-black text-[#FF5500] tabular-nums">
                {venues.length}
              </p>
              <p className="mt-0.5 text-xs font-medium text-zinc-300">Venues</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/65 p-4 backdrop-blur-md">
              <p className="font-display text-3xl font-black text-white">Instant</p>
              <p className="mt-0.5 text-xs font-medium text-zinc-300">Slot Lock</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/65 p-4 backdrop-blur-md">
              <p className="font-display text-3xl font-black text-white tabular-nums">
                50 km
              </p>
              <p className="mt-0.5 text-xs font-medium text-zinc-300">Radius</p>
            </div>
          </div>
        </div>
      </HeroRealAthleteStage>

      {/* PlayPort Home Feed: Sponsored Ads, Offers & Latest Sports Updates */}
      <HomeFeedHub items={feedItems} />

      {/* Entertainment Categories with Real Photos (No Cartoon Icons) & Scroll Reveal */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <ScrollReveal>
          <div className="flex items-end justify-between mb-7">
            <div>
              <Badge variant="accent" className="mb-2">
                Disciplines
              </Badge>
              <h2 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B] sm:text-4xl">
                Choose Your Arena
              </h2>
            </div>
            <Link
              href="/categories"
              className="text-sm font-semibold text-[#FF5500] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              All categories <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat, idx) => (
            <ScrollReveal key={cat.slug} delayMs={idx * 55}>
              <TiltCard className="h-full">
                <Link
                  href={`/explore?category=${cat.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xs transition-all duration-300 hover:border-[#FF5500] hover:bg-[#09090B] hover:text-white"
                >
                  <div className="relative h-36 w-full overflow-hidden bg-[#09090B]">
                    <Image
                      src={cat.image_url ?? "/images/athletes/football-kick.jpg"}
                      alt={cat.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <span className="absolute right-3 bottom-3 rounded-full bg-black/75 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-xs tabular-nums">
                      {cat.venue_count ?? 1} venues
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="text-base font-bold tracking-tight text-[#09090B] group-hover:text-white">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 group-hover:text-zinc-300">
                      {cat.description}
                    </p>
                    <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#FF5500]">
                      Explore {cat.name} <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                    </span>
                  </div>
                </Link>
              </TiltCard>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Popular Venues */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ScrollReveal>
          <div className="flex items-end justify-between mb-6">
            <div>
              <Badge className="mb-2">Top Booked</Badge>
              <h2 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B]">
                Popular Arenas
              </h2>
            </div>
            <Link
              href="/explore?sort=popular"
              className="text-sm font-semibold text-[#FF5500] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              Explore all <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
          </div>
        </ScrollReveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {popularVenues.map((venue, idx) => (
            <ScrollReveal key={venue.id} delayMs={idx * 70}>
              <VenueCard venue={venue} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Nearby South Chennai Corridor */}
      <section className="my-8 border-y border-zinc-200 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <ScrollReveal>
            <div className="flex items-end justify-between mb-6">
              <div>
                <Badge variant="accent" className="mb-2">
                  Nearby Corridor
                </Badge>
                <h2 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B]">
                  Featured Play Zones
                </h2>
              </div>
              <Link
                href="/explore?locality=Velachery"
                className="text-sm font-semibold text-[#FF5500] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Check distance <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Link>
            </div>
          </ScrollReveal>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {nearbyVelachery.slice(0, 4).map((venue, idx) => (
              <ScrollReveal key={venue.id} delayMs={idx * 70}>
                <VenueCard venue={venue} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Trending & Recommended */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <ScrollReveal>
          <div className="mb-6">
            <Badge className="mb-2">Player Favorites</Badge>
            <h2 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B]">
              Highest Rated Arenas
            </h2>
          </div>
        </ScrollReveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {trendingVenues.map((venue, idx) => (
            <ScrollReveal key={venue.id} delayMs={idx * 70}>
              <VenueCard venue={venue} />
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Recently Added */}
      <section className="mx-auto max-w-7xl px-4 py-8 pb-16 sm:px-6">
        <ScrollReveal>
          <div className="mb-6">
            <Badge variant="accent" className="mb-2">New Arrivals</Badge>
            <h2 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B]">
              Recently Added
            </h2>
          </div>
        </ScrollReveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {recentlyAdded.map((venue, idx) => (
            <ScrollReveal key={venue.id} delayMs={idx * 70}>
              <VenueCard venue={venue} />
            </ScrollReveal>
          ))}
        </div>
      </section>
    </div>
    </HomepageIntro>
  );
}
