import Image from "next/image";
import Link from "next/link";

export function BrandLogo({
  href = "/",
  subtitle,
  dark = false,
}: {
  href?: string;
  subtitle?: string;
  dark?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-3 group">
      <span
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0A0A0D] transition-transform duration-300 group-hover:scale-105 ${
          dark
            ? "ring-1 ring-white/15 shadow-[0_8px_20px_-6px_rgba(255,85,0,0.45)]"
            : "ring-1 ring-zinc-900/12 shadow-[0_8px_20px_-6px_rgba(9,9,11,0.32)]"
        }`}
      >
        <Image
          src="/images/brand/playport-mark.png"
          alt="PlayPort emblem"
          fill
          sizes="40px"
          className="object-cover"
          priority
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-2xl font-extrabold uppercase tracking-tight ${
            dark ? "text-white" : "text-[#09090B]"
          }`}
        >
          PLAY<span className="text-[#FF5500]">PORT</span>
        </span>
        {subtitle && (
          <span
            className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
              dark ? "text-zinc-400" : "text-zinc-500"
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
