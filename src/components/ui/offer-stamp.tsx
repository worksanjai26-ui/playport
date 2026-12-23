/**
 * Round sticker-style offer label: small words on top, the deal big in the
 * middle, small words underneath, inside a dashed ring.
 */
export function splitDiscount(text: string) {
  const match = text.match(/₹\s?[\d,]+|\d+\s?%/);
  if (!match || match.index === undefined) {
    return { top: "Great", value: "Deal", bottom: text };
  }
  const top = text.slice(0, match.index).trim();
  const bottom = text.slice(match.index + match[0].length).trim();
  return {
    top: top || "Great deal",
    value: match[0].replace(/\s/g, ""),
    bottom: bottom || "Off",
  };
}

export function OfferStamp({
  top,
  value,
  bottom,
  size = 72,
  className = "",
}: {
  top: string;
  value: string;
  bottom: string;
  size?: number;
  className?: string;
}) {
  const big = value.length > 4 ? size * 0.23 : size * 0.28;
  // Near the top and bottom the dashed ring is narrow, so the small words shrink
  // with their length to stay inside it (bold capitals are about 0.7em wide).
  const small = (text: string) => Math.min(size * 0.1, (size * 0.56) / (Math.max(text.length, 1) * 0.7));
  return (
    <span
      role="img"
      aria-label={`${top} ${value} ${bottom}`}
      style={{ width: size, height: size }}
      className={`pointer-events-none flex shrink-0 items-center justify-center rounded-full bg-brand p-[3px] text-white shadow-[0_1px_2px_rgba(0,0,0,0.18),0_4px_14px_rgba(0,0,0,0.22)] ring-2 ring-white ${className}`}
    >
      <span className="flex h-full w-full flex-col items-center justify-center rounded-full border-[1.5px] border-dashed border-white/80 text-center uppercase leading-none">
        <span style={{ fontSize: small(top) }} className="max-w-[64%] whitespace-nowrap font-bold">
          {top}
        </span>
        <span style={{ fontSize: big }} className="my-[2px] font-extrabold tabular-nums">
          {value}
        </span>
        <span style={{ fontSize: small(bottom) }} className="max-w-[64%] whitespace-nowrap font-bold">
          {bottom}
        </span>
      </span>
    </span>
  );
}
