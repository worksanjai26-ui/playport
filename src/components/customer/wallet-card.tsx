import Link from "next/link";
import { ChevronRight, Coins } from "lucide-react";
import { formatDateIST, formatINR } from "@/lib/utils";
import type { WalletSummary } from "@/lib/wallet";

/** Home-screen wallet: the coin balance and a nudge to play again. */
export function WalletCard({ wallet }: { wallet: WalletSummary }) {
  const { balance, pending, nextExpiry } = wallet;
  const nudge = nextExpiry
    ? nextExpiry.daysLeft <= 30
      ? `${formatINR(nextExpiry.coins)} expires in ${nextExpiry.daysLeft} day${nextExpiry.daysLeft === 1 ? "" : "s"} (${formatDateIST(nextExpiry.date)})`
      : `Valid till ${formatDateIST(nextExpiry.date)}`
    : pending > 0
      ? `${formatINR(pending)} more lands after your next game`
      : "5% back on every game you play";

  return (
    <section aria-labelledby="wallet-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="wallet-heading" className="text-xl font-bold text-black">Wallet</h2>
        <Link href="/wallet" className="inline-flex items-center gap-0.5 text-sm font-bold text-black hover:underline">
          See all <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Compact: one row with the balance, a short line, and the next step. */}
      <Link
        href="/wallet"
        className="tactile relative flex items-center gap-3 overflow-hidden rounded-2xl bg-brand px-4 py-3 text-white"
      >
        <span aria-hidden className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/10" />
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand">
          <Coins className="h-5 w-5" strokeWidth={2.25} />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block text-lg font-bold leading-tight">
            {formatINR(balance)} <span className="text-sm font-semibold">in coins</span>
          </span>
          <span className={`block truncate text-xs font-medium ${nextExpiry && nextExpiry.daysLeft <= 30 ? "font-bold text-white" : "text-white/90"}`}>
            {nudge}
          </span>
        </span>
        <ChevronRight className="relative h-5 w-5 shrink-0" />
      </Link>
    </section>
  );
}
