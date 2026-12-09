import Link from "next/link";
import { BrandLogo } from "@/components/common/brand-logo";

export function CustomerFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-800 bg-[#09090B] text-zinc-400">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <BrandLogo href="/" dark subtitle="Sports & Arenas" />
          <p className="text-xs leading-relaxed text-zinc-400">
            Location-first discovery and instant slot reservation for football turfs,
            badminton courts, gyms, swimming pools, esports arenas, and bowling alleys.
          </p>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-white">
            Popular Cities &amp; Zones
          </h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/explore?locality=Chennai" className="hover:text-[#FF5500] transition-colors">Chennai Arenas</Link></li>
            <li><Link href="/explore?locality=Bengaluru" className="hover:text-[#FF5500] transition-colors">Bengaluru Arenas</Link></li>
            <li><Link href="/explore?locality=Mumbai" className="hover:text-[#FF5500] transition-colors">Mumbai Arenas</Link></li>
            <li><Link href="/explore?locality=Hyderabad" className="hover:text-[#FF5500] transition-colors">Hyderabad Arenas</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-white">
            Portals
          </h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/explore" className="hover:text-[#FF5500] transition-colors">Customer Discovery</Link></li>
            <li><Link href="/owner/dashboard" className="hover:text-[#FF5500] transition-colors">Entertainment Owner Studio</Link></li>
            <li><Link href="/admin/dashboard" className="hover:text-[#FF5500] transition-colors">Platform Admin Console</Link></li>
            <li><Link href="/register" className="hover:text-[#FF5500] transition-colors">Partner Registration</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-white">
            Platform Highlights
          </h3>
          <ul className="space-y-2 text-xs text-zinc-400">
            <li>PostgreSQL Slot-Lock Protection</li>
            <li>PostGIS Spatial Radius Search</li>
            <li>Asia/Kolkata Timezone Native</li>
            <li>Simulated Test Checkout</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-zinc-900 py-4 text-center text-xs text-zinc-500">
        &copy; {new Date().getFullYear()} PlayPort • Sports &amp; Entertainment Booking Platform
      </div>
    </footer>
  );
}
