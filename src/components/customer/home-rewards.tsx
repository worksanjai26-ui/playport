import Link from "next/link";
import { TicketPercent, Wallet } from "lucide-react";
import { COUPONS, couponEnd } from "@/lib/coupons";
import { formatDateIST, formatINR } from "@/lib/utils";
import type { WalletSummary } from "@/lib/wallet";

/** Two square tiles, like home-screen widgets: the best flat discount, and the coins from past games.
    Both notes take two lines on phones, so the big numbers line up. */
export function HomeRewards({ wallet }: { wallet: WalletSummary }) {
  // The biggest flat discount that still works today.
  const deal = COUPONS.flatMap((c) => ("flat" in c.off && couponEnd(c) > new Date() ? [{ ...c, flat: c.off.flat }] : [])).sort(
    (a, b) => b.flat - a.flat,
  )[0];
  const { balance, nextExpiry } = wallet;

  const tile = "flex aspect-square flex-col justify-between gap-3 rounded-3xl bg-white p-4 sm:aspect-[5/3] sm:p-6";
  const big = "block text-[clamp(30px,9.5vw,44px)] font-bold leading-none tracking-[-0.03em] text-black tabular-nums";

  return (
    <section aria-label="Save on your games" className="grid grid-cols-2 gap-3 sm:gap-5">
      {deal && (
        <Link href="/explore" className={tile}>
          <span className="flex items-center gap-2 text-[15px] font-semibold text-black">
            <TicketPercent className="h-5 w-5 text-zinc-500" aria-hidden /> Offer
          </span>
          <span>
            <span className={big}>
              {formatINR(deal.flat)}
              <span className="text-[17px] font-semibold tracking-normal"> off</span>
            </span>
            <span className="mt-2 block min-h-9 text-balance text-[13px] leading-snug text-zinc-600 sm:min-h-0">
              On bookings above {formatINR(deal.minBase ?? 0)}
            </span>
          </span>
        </Link>
      )}
      <Link href="/wallet" className={tile}>
        <span className="flex items-center gap-2 text-[15px] font-semibold text-black">
          <Wallet className="h-5 w-5 text-zinc-500" aria-hidden /> Coins
        </span>
        <span>
          <span className={big}>{balance > 0 ? formatINR(balance) : "5%"}</span>
          <span className="mt-2 block min-h-9 text-balance text-[13px] leading-snug text-zinc-600 sm:min-h-0">
            {balance > 0 && nextExpiry
              ? `Use ${formatINR(nextExpiry.coins)} by ${formatDateIST(nextExpiry.date)}`
              : balance > 0
                ? "Ready for your next game"
                : "Back in coins on every game"}
          </span>
        </span>
      </Link>
    </section>
  );
}
