"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  Check,
  Coins,
  Gift,
  Hourglass,
  Share2,
  ShoppingBag,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import { formatDateIST, formatINR } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import {
  COIN_MAX_SHARE,
  COIN_RATE,
  COIN_VALID_DAYS,
  EXPIRY_REMINDER_DAYS,
  type WalletEntry,
  type WalletSummary,
} from "@/lib/wallet";
import { REFERRAL, referralCode } from "@/lib/referral";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "earned", label: "Earned" },
  { key: "spent", label: "Used" },
  { key: "pending", label: "On the way" },
  { key: "expired", label: "Expired" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];
const coinsText = (n: number) => `${n.toLocaleString("en-IN")} ${n === 1 ? "coin" : "coins"}`;

export function WalletScreen({
  wallet,
  username,
}: {
  wallet: WalletSummary;
  username: string;
}) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const shown = wallet.entries.filter((e) => filter === "all" || e.kind === filter);
  const years = [...new Set(shown.map((e) => e.playedAt.slice(0, 4)))];
  const soon = wallet.nextExpiry && wallet.nextExpiry.daysLeft <= 30 ? wallet.nextExpiry : null;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-10 sm:px-6">
      <div className="flex items-center gap-2">
        <Link
          href="/"
          aria-label="Back to Home"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white text-black"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-bold text-black">Wallet</h1>
      </div>

      {/* Balance: what it's worth in rupees, big; the coin count small. */}
      <div className="relative mt-4 overflow-hidden rounded-2xl bg-brand p-5 text-white">
        <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -bottom-14 right-16 h-28 w-28 rounded-full bg-white/10" />
        <p className="relative text-xs font-semibold text-white/85">You can spend</p>
        <p className="relative mt-0.5 text-4xl font-bold leading-none tabular-nums">{formatINR(wallet.balance)}</p>
        <p className="relative mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold">
          <Coins className="h-3.5 w-3.5" /> {coinsText(wallet.balance)} · 1 coin = ₹1
        </p>
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-white/15 p-3">
            <p className="text-xs font-medium text-white/85">On the way</p>
            <p className="text-base font-bold tabular-nums">{formatINR(wallet.pending)}</p>
          </div>
          <div className="rounded-xl bg-white/15 p-3">
            <p className="text-xs font-medium text-white/85">Earned so far</p>
            <p className="text-base font-bold tabular-nums">{formatINR(wallet.lifetime)}</p>
          </div>
        </div>
        <p className="relative mt-3 text-xs font-medium text-white/90">
          Use coins at checkout for up to {Math.round(COIN_MAX_SHARE * 100)}% of any booking.
        </p>
      </div>

      {/* Expiry dates, with the reminder setting right below them. */}
      <section aria-labelledby="expiry-heading" className="mt-6">
        <h2 id="expiry-heading" className="text-base font-bold text-black">When your coins expire</h2>
        {soon && (
          <p role="status" className="mt-2 flex items-center gap-2 rounded-xl bg-brand-tint px-3 py-2 text-sm font-semibold text-black">
            <Timer className="h-4 w-4 shrink-0 text-brand" />
            {formatINR(soon.coins)} expires in {soon.daysLeft} day{soon.daysLeft === 1 ? "" : "s"}. Use it on your next booking.
          </p>
        )}
        {wallet.expiries.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-600">
            No coins to expire. Coins you earn stay valid for {COIN_VALID_DAYS} days after the game.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-black/5 overflow-hidden rounded-2xl border border-black/10 bg-white">
            {wallet.expiries.slice(0, 5).map((x) => (
              <li key={x.date} className="flex items-center justify-between gap-3 px-4 py-3">
                <span>
                  <span className="block text-sm font-semibold text-black">{formatDateIST(x.date)}</span>
                  <span className={`text-xs ${x.daysLeft <= 30 ? "font-semibold text-red-700" : "text-zinc-500"}`}>
                    in {x.daysLeft} day{x.daysLeft === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-sm font-bold tabular-nums text-black">{formatINR(x.coins)}</span>
                  <span className="text-[11px] text-zinc-500">{coinsText(x.coins)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 flex items-center gap-2 text-xs font-medium text-zinc-600">
          <Bell className="h-4 w-4 shrink-0 text-brand" />
          We&apos;ll remind you {EXPIRY_REMINDER_DAYS} days before any coins expire.
        </p>
      </section>

      {/* Ways to earn */}
      <section aria-labelledby="earn-heading" className="mt-6">
        <h2 id="earn-heading" className="text-base font-bold text-black">Ways to earn</h2>
        <ul className="mt-2 space-y-2">
          {[
            {
              icon: Trophy,
              title: "Play a game",
              body: `${Math.round(COIN_RATE * 100)}% back once you've played. A ₹1,200 game earns ${coinsText(Math.round(1200 * COIN_RATE))}.`,
              tag: `+${Math.round(1200 * COIN_RATE)} coins`,
            },
            {
              icon: CalendarCheck,
              title: "Book longer or bring your squad",
              body: `A 2-hour slot at ₹2,400 earns ${coinsText(Math.round(2400 * COIN_RATE))}.`,
              tag: `+${Math.round(2400 * COIN_RATE)} coins`,
            },
            {
              icon: Users,
              title: "Refer a friend",
              body: `${coinsText(REFERRAL.youGet)} when they finish their first game${REFERRAL.live ? "" : ". Starting soon"}.`,
              tag: `+${REFERRAL.youGet} coins`,
            },
          ].map(({ icon: Icon, title, body, tag }) => (
            <li key={title} className="flex items-start gap-3 rounded-2xl border border-black/10 bg-white p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-black">{title}</span>
                <span className="block text-xs text-zinc-600">{body}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white">{tag}</span>
            </li>
          ))}
        </ul>
        <Link
          href="/explore"
          className="mt-3 flex h-12 items-center justify-center gap-2 rounded-full bg-brand text-sm font-bold text-white active:scale-[0.98] transition-transform"
        >
          <ShoppingBag className="h-4 w-4" /> Book a game, earn coins
        </Link>
      </section>

      <ReferFriend username={username} />

      {/* Activity */}
      <section aria-labelledby="activity-heading" className="mt-8">
        <h2 id="activity-heading" className="text-base font-bold text-black">Activity</h2>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto no-scrollbar px-4">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer ${
                filter === f.key ? "bg-brand text-white" : "border border-black/10 bg-white text-black"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon={Coins}
            title="Nothing here yet"
            body="Each game you play adds 5% back as coins, listed here with when they expire."
            action={{ label: "Book a game", href: "/explore" }}
          />
        ) : (
          years.map((year) => (
            <div key={year} className="mt-4">
              <p className="text-sm font-semibold text-zinc-500">{year}</p>
              <ul className="mt-1 divide-y divide-black/10">
                {shown
                  .filter((e) => e.playedAt.startsWith(year))
                  .map((e) => (
                    <ActivityRow key={e.id} entry={e} />
                  ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

/** Refer a friend: what both people get, the code, and one tap to share it. */
function ReferFriend({ username }: { username: string }) {
  const code = referralCode(username);
  const [copied, setCopied] = useState(false);
  const message = `Join me on PlayPort and get ${formatINR(REFERRAL.friendGets)} off your first booking. Use my code ${code}.`;

  // Invite through PlayPort's sheet: send to people you follow first, other apps below.
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  function share() {
    setShareItem({ title: "Invite a friend", text: message, path: `/register?ref=${encodeURIComponent(code)}`, message });
  }
  function noteShared(text: string) {
    if (!/copied/i.test(text)) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section aria-labelledby="refer-heading" className="mt-6 rounded-2xl border border-brand/30 bg-brand-tint p-4">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={noteShared} />
      <div className="flex items-center gap-2">
        <Gift className="h-5 w-5 text-brand" />
        <h2 id="refer-heading" className="text-base font-bold text-black">Refer a friend</h2>
        {!REFERRAL.live && (
          <span className="ml-auto rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-brand">Rewards start soon</span>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-white p-3">
          <p className="text-[11px] font-semibold text-zinc-500">You get</p>
          <p className="text-lg font-bold text-black">{formatINR(REFERRAL.youGet)}</p>
          <p className="text-[11px] text-zinc-600">in coins after their first game</p>
        </div>
        <div className="rounded-xl bg-white p-3">
          <p className="text-[11px] font-semibold text-zinc-500">Your friend gets</p>
          <p className="text-lg font-bold text-black">{formatINR(REFERRAL.friendGets)} off</p>
          <p className="text-[11px] text-zinc-600">their first booking</p>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        <p className="flex h-11 items-center justify-center gap-2 rounded-full border border-dashed border-brand bg-white px-3 text-sm">
          <span className="text-xs font-medium text-zinc-500">Your code</span>
          <span className="truncate font-extrabold tracking-wide text-brand">{code}</span>
        </p>
        <button
          type="button"
          onClick={share}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-sm font-bold text-white active:scale-95 transition-transform cursor-pointer"
        >
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
          {copied ? "Link copied" : "Invite a friend"}
        </button>
      </div>
    </section>
  );
}

function ActivityRow({ entry }: { entry: WalletEntry }) {
  const meta = {
    earned: { icon: Coins, tint: "bg-brand-tint text-brand", sign: "+", amount: "text-emerald-700", note: `Valid till ${formatDateIST(entry.expiresAt)}` },
    spent: { icon: ShoppingBag, tint: "bg-zinc-100 text-black", sign: "−", amount: "text-black", note: "Used on a booking" },
    pending: { icon: Hourglass, tint: "bg-zinc-100 text-zinc-600", sign: "+", amount: "text-zinc-500", note: "Adds after you play" },
    expired: { icon: Coins, tint: "bg-zinc-100 text-zinc-400", sign: "", amount: "text-zinc-400 line-through", note: `Expired on ${formatDateIST(entry.expiresAt)}` },
  }[entry.kind];
  const Icon = meta.icon;

  return (
    <li className="flex items-start gap-3 py-3.5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.tint}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-black">{entry.venueName}</p>
        <p className="text-xs text-zinc-500">{meta.note}</p>
      </div>
      <div className="text-right">
        <p className={`text-base font-bold tabular-nums ${meta.amount}`}>
          {meta.sign}
          {formatINR(entry.coins)}
        </p>
        <p className="text-xs text-zinc-500">{formatDateIST(entry.playedAt)}</p>
      </div>
    </li>
  );
}
