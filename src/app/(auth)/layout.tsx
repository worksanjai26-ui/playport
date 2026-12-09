import Link from "next/link";
import { BrandLogo } from "@/components/common/brand-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#09090B] text-white flex flex-col relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(255,85,0,0.28), transparent 45%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.08), transparent 40%)",
        }}
      />
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
        <BrandLogo href="/" dark subtitle="Unified Auth" />
        <Link
          href="/explore"
          className="text-xs font-bold uppercase tracking-wider text-zinc-300 hover:text-[#FF5500]"
        >
          Browse Chennai Venues &rarr;
        </Link>
      </header>
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        {children}
      </main>
    </div>
  );
}
