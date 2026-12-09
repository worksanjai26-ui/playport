"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";

export interface AthleteSlide {
  id: string;
  imageSrc: string;
  alt: string;
  objectPosition: string;
  motionVariant: "a" | "b";
  venue: string;
  locality: string;
  category: string;
  price: string;
  href: string;
}

export const ATHLETE_SLIDES: AthleteSlide[] = [
  {
    id: "football",
    imageSrc: "/images/athletes/football-kick.jpg",
    alt: "Football player mid-stride kicking a football on grass pitch",
    objectPosition: "52% 28%",
    motionVariant: "a",
    venue: "Marina Kickoff Turf",
    locality: "Velachery, Chennai",
    category: "FIFA 7v7 Turf",
    price: "₹1,200 / hr",
    href: "/venues/marina-kickoff-turf-velachery",
  },
  {
    id: "gym",
    imageSrc: "/images/athletes/gym-strength.jpg",
    alt: "Strength athlete lifting loaded barbell in dark fitness studio",
    objectPosition: "50% 25%",
    motionVariant: "b",
    venue: "T. Nagar IronWorks Club",
    locality: "T. Nagar, Chennai",
    category: "Strength & Conditioning",
    price: "₹299 / day pass",
    href: "/venues/tnagar-ironworks-fitness-club",
  },
  {
    id: "swimming",
    imageSrc: "/images/athletes/swimmer-dive.jpg",
    alt: "Competitive swimmers diving into Olympic pool",
    objectPosition: "50% 35%",
    motionVariant: "a",
    venue: "Adyar BlueWave Aquatics",
    locality: "Adyar, Chennai",
    category: "25m Ozone Pool",
    price: "₹350 / session",
    href: "/venues/adyar-bluewave-aquatics",
  },
  {
    id: "badminton",
    imageSrc: "/images/athletes/badminton-smash.jpg",
    alt: "Badminton player airborne executing a jump smash",
    objectPosition: "48% 22%",
    motionVariant: "b",
    venue: "Anna Nagar Shuttle Pavilion",
    locality: "Anna Nagar, Chennai",
    category: "BWF Wooden Courts",
    price: "₹450 / hr",
    href: "/venues/anna-nagar-shuttle-pavilion",
  },
];

export function HeroRealAthleteStage({ children }: { children: React.ReactNode }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [reducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 0, py: 0 });
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY < 900) {
        setScrollY(window.scrollY);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % ATHLETE_SLIDES.length);
    }, 5200);
    return () => clearInterval(id);
  }, [reducedMotion]);

  const current = ATHLETE_SLIDES[activeIdx];

  function handlePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 4,
      ry: nx * 5,
      px: -nx * 22,
      py: -ny * 14,
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0, px: 0, py: 0 });
  }

  return (
    <section
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative min-h-[86vh] overflow-hidden bg-[#09090B] text-white border-b border-zinc-800 flex flex-col justify-center"
    >
      {/* Full-Viewport Moving Real Human Athlete Background with Scroll Parallax */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          transform: reducedMotion
            ? undefined
            : `translate3d(0, ${Math.round(scrollY * 0.16)}px, 0)`,
        }}
        aria-hidden="true"
      >
        {ATHLETE_SLIDES.map((slide, idx) => {
          const isCurrent = idx === activeIdx;
          const motionClass = reducedMotion
            ? ""
            : slide.motionVariant === "a"
            ? "animate-athlete-motion-a"
            : "animate-athlete-motion-b";

          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
                isCurrent ? "opacity-100" : "opacity-0"
              }`}
              style={{
                transform: `translate3d(${tilt.px}px, ${tilt.py}px, 0) scale(1.04)`,
                transition: "opacity 1s ease-out, transform 0.35s ease-out",
              }}
            >
              <div className={`relative h-full w-full ${motionClass}`}>
                <Image
                  src={slide.imageSrc}
                  alt={slide.alt}
                  fill
                  priority={idx === 0}
                  sizes="100vw"
                  style={{ objectPosition: slide.objectPosition }}
                  className="object-cover brightness-[0.82] contrast-[1.1] saturate-[1.06]"
                />
              </div>
            </div>
          );
        })}

        {/* Cinematic Dark & Orange Rim Readability Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/80 to-[#09090B]/20 lg:via-[#09090B]/65" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/45" />
        <div className="absolute -right-24 top-1/4 h-96 w-96 rounded-full bg-[#FF5500]/20 blur-3xl mix-blend-screen" />

        {!reducedMotion && (
          <div className="animate-arena-sweep absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent" />
        )}
      </div>

      {/* Foreground Hero Content */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">{children}</div>

          {/* Sleek Floating Venue Spotlight Card (auto-syncs with live motion backdrop) */}
          <div className="lg:col-span-5 flex lg:justify-end">
            <div
              className="w-full max-w-sm rounded-3xl border border-white/15 bg-black/70 p-6 backdrop-blur-xl shadow-[0_28px_70px_-15px_rgba(0,0,0,0.85)] transition-transform duration-200 ease-out"
              style={{
                transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase tracking-widest text-[#FF5500]">
                  {current.category}
                </span>
                <span className="text-sm font-bold tabular-nums text-white">
                  {current.price}
                </span>
              </div>

              <div className="mt-4">
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-normal text-white">
                  {current.venue}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <MapPin className="h-3.5 w-3.5 text-[#FF5500]" strokeWidth={1.75} />
                  {current.locality}
                </p>
              </div>

              <div className="mt-5">
                <Link
                  href={current.href}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5500] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#E04800] transition-colors"
                >
                  Book This Arena
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
