"use client";

import { useState } from "react";
import { Check, ChevronDown, Clock, X } from "lucide-react";
import { COUPONS, couponEnd, endsLabel, evaluateCoupon, type CouponContext } from "@/lib/coupons";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

type Result = ReturnType<typeof evaluateCoupon>;
function relevance(r: Result) {
  if (r.ok) return 1000 + r.discount;
  if (r.progress) return 100 + (r.progress.have / r.progress.need) * 100; // closer = higher
  return 0;
}

/**
 * Every PlayPort offer, checked against this booking. Ones that work can be
 * applied in one tap; ones that don't say what's missing and how to fix it,
 * with a bar for "spend above ₹X" offers.
 */
export function BookingOffers({
  ctx,
  applied,
  claimed,
  onApply,
  onRemove,
}: {
  ctx: CouponContext;
  applied: string | null;
  /** The offer the player claimed before coming here: listed first among those that work. */
  claimed: string | null;
  onApply: (code: string) => void;
  onRemove: () => void;
}) {
  const now = ctx.now ?? new Date();
  const rows = COUPONS.filter((c) => couponEnd(c, now) > now)
    .map((c) => ({ c, r: evaluateCoupon(c, ctx) }))
    // Most relevant first: offers that work (biggest saving on top), then the
    // locked ones you're closest to unlocking, then ones that need a different day or sport.
    .sort((a, b) => Number(b.r.ok) - Number(a.r.ok) || Number(b.c.code === claimed) - Number(a.c.code === claimed) || relevance(b.r) - relevance(a.r));

  const [showAll, setShowAll] = useState(false);
  if (rows.length === 0) return null;

  // Offers that work, plus the closest locked one; the rest fold away.
  const firstLocked = rows.findIndex(({ r }) => !r.ok);
  const foldAt = firstLocked < 0 ? rows.length : firstLocked + 1;
  const visibleCount = showAll ? rows.length : foldAt;
  const extra = rows.length - foldAt;

  return (
    <section aria-labelledby="bw-offers">
      <p id="bw-offers" className="mb-1.5 text-[13px] font-semibold text-black">
        Offers for this booking
      </p>
      <ul className="space-y-2">
        {rows.slice(0, visibleCount).map(({ c, r }) => {
          const isApplied = applied === c.code && r.ok;
          return (
            <li
              key={c.code}
              className={`animate-fade-up rounded-xl border p-3 ${
                isApplied ? "border-brand bg-brand-tint" : r.ok ? "border-black/10 bg-white" : "border-black/10 bg-zinc-50"
              }`}
            >
              <div className="flex items-center gap-2">
                {/* On very narrow phones the code sits above the title, so the title keeps its room. */}
                <div className="flex min-w-0 flex-1 items-center gap-2 max-[359px]:flex-col max-[359px]:items-start max-[359px]:gap-1">
                  <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 text-xs font-bold text-black">
                    {c.code}
                  </span>
                  <p className="min-w-0 text-[13px] font-semibold leading-snug text-black">{c.title}</p>
                </div>
                {isApplied ? (
                  <button
                    type="button"
                    onClick={onRemove}
                    aria-label={`Remove offer ${c.code}`}
                    className="relative after:absolute after:inset-x-0 after:-inset-y-1 inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-black/15 bg-white px-3 text-xs font-bold text-black active:scale-95 transition-transform cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" /> Remove
                  </button>
                ) : r.ok ? (
                  <button
                    type="button"
                    onClick={() => onApply(c.code)}
                    aria-label={`Apply ${c.code}`}
                    className="relative after:absolute after:inset-x-0 after:-inset-y-1 inline-flex h-9 shrink-0 items-center rounded-full border border-black/15 bg-white px-3 text-xs font-bold text-black hover:bg-zinc-50 cursor-pointer"
                  >
                    Apply
                  </button>
                ) : null}
              </div>

              {r.ok ? (
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-600" suppressHydrationWarning>
                  <span className={`inline-flex items-center gap-1 font-bold ${isApplied ? "text-black" : "text-emerald-700"}`}>
                    {isApplied && <Check className="h-3 w-3 text-zinc-500" />}
                    {isApplied ? `Applied: ${inr(r.discount)} off` : `Save ${inr(r.discount)}`}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {endsLabel(couponEnd(c, now), now)}
                  </span>
                </p>
              ) : (
                <div className="mt-1 text-xs">
                  <p className="text-zinc-700">{r.reason}</p>
                  {r.progress && (
                    <div className="mt-1 flex items-center gap-2">
                      <div
                        className="h-1 flex-1 overflow-hidden rounded-full bg-black/10"
                        role="progressbar"
                        aria-label={`${inr(r.progress.have)} of ${inr(r.progress.need)}`}
                        aria-valuemin={0}
                        aria-valuemax={r.progress.need}
                        aria-valuenow={r.progress.have}
                      >
                        <div
                          className="h-full rounded-full bg-brand transition-[width] duration-300"
                          style={{ width: `${Math.min(100, (r.progress.have / r.progress.need) * 100)}%` }}
                        />
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums text-black">
                        {inr(Math.max(0, r.progress.need - r.progress.have))} to go
                      </span>
                    </div>
                  )}
                  <details className="group -mt-2 -mb-3">
                    <summary className="inline-flex h-11 cursor-pointer list-none items-center font-semibold text-brand [&::-webkit-details-marker]:hidden">
                      How to use it
                    </summary>
                    <p className="-mt-2 pb-3 text-zinc-600">{r.fix}</p>
                  </details>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {extra > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="mt-1 inline-flex h-9 items-center gap-1 px-1 text-xs font-semibold text-brand cursor-pointer"
        >
          {showAll ? "Show fewer offers" : `${extra} more ${extra === 1 ? "offer" : "offers"}`}
          <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${showAll ? "rotate-180" : ""}`} />
        </button>
      )}
    </section>
  );
}
