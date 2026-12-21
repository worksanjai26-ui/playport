import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { BrandLogo } from "@/components/common/brand-logo";

const columns: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Play",
    links: [
      { label: "Turf & football", href: "/explore?category=turf" },
      { label: "Badminton", href: "/explore?category=badminton" },
      { label: "Swimming", href: "/explore?category=swimming" },
      { label: "Gaming", href: "/explore?category=gaming" },
      { label: "All categories", href: "/categories" },
    ],
  },
  {
    title: "Your account",
    links: [
      { label: "My bookings", href: "/bookings" },
      { label: "Messages", href: "/messages" },
      { label: "Community", href: "/community" },
      { label: "Profile", href: "/profile" },
    ],
  },
  {
    title: "Discover",
    links: [
      { label: "Popular arenas", href: "/explore?sort=popular" },
      { label: "Top rated", href: "/explore?sort=rating_desc" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
];

const cities = ["Chennai", "Bengaluru", "Mumbai", "Hyderabad", "Pune", "Coimbatore"];

const linkClass =
  "inline-flex min-h-8 items-center text-sm text-zinc-400 transition-colors hover:text-white focus-visible:text-white";

export function CustomerFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-12 bg-[#09090B] text-zinc-400" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">
        Site links
      </h2>

      <div className="mx-auto max-w-7xl px-4 pt-10 pb-8 sm:px-6 md:pt-14">
        {/* Brand + partner call to action */}
        <div className="flex flex-col gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-sm space-y-3">
            <BrandLogo href="/" dark subtitle="Sports & Arenas" />
            <p className="text-sm leading-relaxed text-zinc-400">
              Find and book turfs, courts, pools, gyms and gaming arenas near you, with instant
              confirmation.
            </p>
          </div>
          <Link
            href="/explore"
            className="tactile group inline-flex items-center justify-between gap-4 self-start rounded-2xl border border-white/10 bg-white/5 px-5 py-4 transition-colors hover:border-brand/60 hover:bg-white/10 md:self-auto"
          >
            <span>
              <span className="block text-sm font-bold text-white">Ready to play today?</span>
              <span className="block text-xs text-zinc-400">Browse verified arenas and reserve your slot instantly.</span>
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
              <ArrowUpRight className="h-4.5 w-4.5" />
            </span>
          </Link>
        </div>

        {/* Link columns */}
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 py-8 md:grid-cols-4">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-bold uppercase tracking-widest text-white">{col.title}</h3>
              <ul className="mt-3 space-y-1">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Cities */}
        <div className="border-t border-white/10 pt-6">
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white">
            <MapPin className="h-3.5 w-3.5 text-brand" /> Popular cities
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {cities.map((city) => (
              <li key={city}>
                <Link
                  href={`/explore?locality=${encodeURIComponent(city)}`}
                  className="inline-flex h-8 items-center rounded-full border border-white/10 px-3 text-xs font-medium text-zinc-300 transition-colors hover:border-white/30 hover:text-white"
                >
                  {city}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>&copy; {year} PlayPort. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Made in Chennai, India</span>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
