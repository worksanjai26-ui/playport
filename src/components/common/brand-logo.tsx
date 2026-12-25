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
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0A0A0D] ${dark ? "ring-1 ring-white/15" : ""}`}
      >
        <Image
          src="/images/brand/playport-mark.png"
          alt="PlayPort emblem"
          fill
          sizes="36px"
          className="object-cover"
          priority
        />
      </span>
      {!compact && <span className="flex flex-col leading-none">
        <span
          className={`font-display text-xl font-extrabold uppercase tracking-tight ${
            dark ? "text-white" : "text-black"
          }`}
        >
          PLAY<span className="text-brand">PORT</span>
        </span>
        {subtitle && (
          <span
            className={`mt-0.5 hidden whitespace-nowrap text-[11px] font-semibold min-[360px]:block ${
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
