import Link from "next/link";
import { Flame, Wallet } from "lucide-react";
import { STREAK_GOAL, streakNote } from "@/lib/play-streak";
import { formatDateIST, formatINR } from "@/lib/utils";
import type { WalletSummary } from "@/lib/wallet";

/** Two square tiles, like home-screen widgets: games played this month, and the coins from them.
    Laptops get short tiles; `stacked` puts one above the other, to fill the space beside a row of arenas.
    Both notes take two lines on phones, so the big numbers line up. */
export function HomeRewards({ wallet, games, stacked = false }: { wallet: WalletSummary; games: number; stacked?: boolean }) {
  const { balance, nextExpiry } = wallet;

  const tile = "flex aspect-square flex-col justify-between gap-3 rounded-3xl bg-white p-4 sm:aspect-[5/3] sm:p-6 lg:aspect-auto lg:min-h-36 lg:p-5";
  const big = "block text-[clamp(30px,9.5vw,44px)] font-bold leading-none tracking-[-0.03em] text-black tabular-nums";

  return (
    <section aria-label="Your games and coins" className={`grid grid-cols-2 gap-3 sm:gap-5 lg:gap-3 lg:h-full ${stacked ? "lg:grid-cols-1" : ""}`}>
      <Link href={games > 0 ? "/bookings" : "/explore"} className={tile}>
        <span className="flex items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold text-black">
          <Flame className="h-5 w-5 text-zinc-500" aria-hidden /> Play streak
        </span>
        <span>
          <span className={big}>
            {games}
            <span className="text-[17px] font-semibold tracking-normal">
              {games < STREAK_GOAL ? ` of ${STREAK_GOAL}` : " games"}
            </span>
          </span>
          <span className="mt-2 block min-h-9 text-balance text-[13px] leading-snug text-zinc-600 sm:min-h-0">
            {streakNote(games)}
          </span>
        </span>
      </Link>
      <Link href="/wallet" className={tile}>
        <span className="flex items-center gap-1.5 whitespace-nowrap text-[15px] font-semibold text-black">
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
