import Link from "next/link";
import { SectionHeader } from "@/components/ui/section-header";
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
    <section aria-labelledby="wallet-heading" className="space-y-4">
      <SectionHeader title="Wallet" id="wallet-heading" href="/wallet" />

      {/* Compact: one row with the balance, a short line, and the next step. */}
      <Link
        href="/wallet"
        className="flex items-center gap-4 rounded-2xl border border-black/10 bg-white p-4 hover:border-black/25"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
          <Coins className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-bold leading-tight text-black tabular-nums">{formatINR(balance)} in coins</span>
          <span className={`mt-0.5 block text-[13px] ${nextExpiry && nextExpiry.daysLeft <= 30 ? "font-semibold text-red-700" : "text-zinc-600"}`}>
            {nudge}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400" />
      </Link>
    </section>
  );
}
