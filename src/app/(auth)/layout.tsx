import Image from "next/image";
import { BrandLogo } from "@/components/common/brand-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-white text-black lg:grid-cols-2">
      {/* Laptops: one photo beside the form. Phones go straight to the form. */}
      <aside className="keep-light-palette relative hidden overflow-hidden bg-obsidian lg:block">
        <Image src="/images/athletes/turf-night.jpg" alt="" fill sizes="50vw" className="object-cover" priority />
        <div className="absolute inset-0 bg-black/45" />
        <div className="relative flex h-full flex-col justify-between p-10 text-white">
          <BrandLogo href="/login" dark />
          <p className="max-w-md text-3xl font-bold leading-tight tracking-tight">
            Book turfs, courts and pools across Chennai.
          </p>
        </div>
      </aside>

      <main className="flex flex-col px-4 py-6 sm:px-8 lg:justify-center lg:py-10">
        <div className="mb-8 lg:hidden">
          <BrandLogo href="/login" />
        </div>
        <div className="flex w-full justify-center">{children}</div>
      </main>
    </div>
  );
}
