import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0A0A0D] text-white flex flex-col relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 78% 52%, rgba(255,85,0,0.16), transparent 42%)",
        }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-end px-4 py-5 sm:px-6">
        <Link
          href="/explore"
          className="text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-[#FF5500] transition-colors"
        >
          Explore Arenas &rarr;
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex items-center px-4 pb-10 pt-2 sm:px-6">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-12">
          {/* Left Half: Centered PlayPort Logo + Quote */}
          <div className="flex flex-col items-center justify-center text-center">
            <Link href="/" className="group inline-flex flex-col items-center">
              <div className="relative h-56 w-56 sm:h-72 sm:w-72 lg:h-80 lg:w-80 transition-transform duration-300 group-hover:scale-[1.02]">
                <Image
                  src="/images/brand/playport-logo-full.png"
                  alt="PlayPort — Sports & Entertainment"
                  fill
                  sizes="(max-width: 640px) 224px, (max-width: 1024px) 288px, 320px"
                  className="object-contain"
                  priority
                />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold uppercase tracking-wide text-white sm:text-3xl">
                Your pass to <span className="text-[#FF5500]">every play</span>
              </p>
            </Link>
          </div>

          {/* Right Half: Login / Register / Reset Panel */}
          <div className="flex w-full items-center justify-center">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
