import Link from "next/link";
import { Compass } from "lucide-react";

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
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF5500] text-white shadow-[0_6px_18px_-4px_rgba(255,85,0,0.55)] transition-transform duration-200 group-hover:scale-105">
        <Compass className="h-5 w-5" strokeWidth={2} />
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
