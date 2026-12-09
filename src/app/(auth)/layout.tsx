import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/common/brand-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0A0A0D] text-white flex flex-col relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 82% 55%, rgba(255,85,0,0.16), transparent 42%)",
        }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="lg:opacity-0 lg:pointer-events-none">
          <BrandLogo href="/" dark subtitle="Unified Auth" />
        </div>
        <Link
          href="/explore"
          className="text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-[#FF5500] transition-colors"
        >
          Explore Arenas &rarr;
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex items-center px-4 py-8 sm:px-6">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Left Side: Seamless PlayPort Logo */}
          <div className="hidden lg:flex flex-col items-center justify-center">
            <Link href="/" className="group block">
              <div className="relative h-80 w-80 transition-transform duration-300 group-hover:scale-[1.02]">
                <Image
                  src="/images/brand/playport-logo-full.png"
                  alt="PlayPort — Sports & Entertainment"
                  fill
                  sizes="320px"
                  className="object-contain"
                  priority
                />
              </div>
            </Link>
          </div>

          {/* Right Side: Login / Register / Reset Panel */}
          <div className="flex w-full justify-center lg:justify-end">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
