import { formatINR } from "@/lib/utils";

/**
 * Price with its discount on one line: offer price large, original struck through,
 * then the percentage off.
 */
export function PriceTag({
  price,
  original,
  unit,
  size = "md",
  className = "",
}: {
  price: number;
  original?: number | null;
  unit?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const discounted = typeof original === "number" && original > price;
  const pct = offerPercent(price, original);
  const priceSize = size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";

  return (
    <div className={`relative ${className}`}>
      <p className="flex flex-wrap items-baseline gap-x-1.5 whitespace-nowrap">
        <span className={`${priceSize} font-bold leading-tight text-black tabular-nums`}>{formatINR(price)}</span>
        {unit && <span className="text-xs font-medium text-zinc-600">/ {unit}</span>}
        {discounted && (
          <del className="text-xs font-medium text-zinc-500 tabular-nums decoration-zinc-500">
            <span className="sr-only">was </span>
            {formatINR(original)}
          </del>
        )}
        {discounted && <span className="text-xs font-semibold text-emerald-700 tabular-nums">{pct}% off</span>}
      </p>
    </div>
  );
}

/** Whole-number discount, or 0 when there is no offer. */
export function offerPercent(price: number, original?: number | null) {
  return typeof original === "number" && original > price ? Math.round(((original - price) / original) * 100) : 0;
}

/** Small "15% off" label next to a venue. */
export function OfferTag({ price, original, className = "" }: { price: number; original?: number | null; className?: string }) {
  const pct = offerPercent(price, original);
  if (!pct) return null;
  return (
    <span className={`rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-700 tabular-nums ${className}`}>
      {pct}% off
    </span>
  );
}
