import Image from "next/image";
import Link from "next/link";

export function BrandLogo({
  href = "/",
  subtitle,
  dark = false,
  compact = false,
}: {
  href?: string;
  subtitle?: string;
  dark?: boolean;
  /** Just the emblem, for tight app bars. */
  compact?: boolean;
}) {
  return (
    <Link href={href} aria-label={compact ? "PlayPort Owner Studio home" : undefined} className="inline-flex min-w-0 items-center gap-2.5 group min-[360px]:gap-3">
      <span
        className={`relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0A0A0D] transition-transform duration-300 group-hover:scale-105 ${
          dark
            ? "ring-1 ring-white/15 shadow-[0_1px_2px_rgba(255,85,0,0.25),0_4px_8px_-2px_rgba(255,85,0,0.25),0_12px_24px_-8px_rgba(255,85,0,0.35)]"
            : "ring-1 ring-zinc-900/12 shadow-[0_1px_2px_rgba(9,9,11,0.12),0_4px_8px_-2px_rgba(9,9,11,0.14),0_12px_24px_-8px_rgba(9,9,11,0.24)]"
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
      {!compact && <span className="flex flex-col leading-none">
        <span
          className={`font-display text-xl font-extrabold uppercase tracking-tight min-[360px]:text-2xl ${
            dark ? "text-white" : "text-black"
          }`}
        >
          PLAY<span className="text-brand">PORT</span>
        </span>
        {subtitle && (
          <span
            className={`mt-0.5 hidden whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.14em] min-[360px]:block ${
              dark ? "text-zinc-400" : "text-zinc-500"
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>}
    </Link>
  );
}
