import { formatINR } from "@/lib/utils";

/**
 * Price with a clear discount: offer price large, original struck through,
 * and the saving in plain words ("Save ₹200 (14% off)").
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
  const saving = discounted ? original - price : 0;
  const pct = discounted ? Math.round((saving / original) * 100) : 0;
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
      </p>
      {discounted && (
        <p className="mt-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
          Save {formatINR(saving)} ({pct}% off)
        </p>
      )}
    </div>
  );
}
