import { statusNow } from "@/lib/played";

/**
 * PlayPort Coins: every game you play gives coins back (1 coin = ₹1).
 * Worked out from the player's bookings (plus invite coins, see lib/referral.ts), so it needs no table of its own:
 * - a completed booking (or a confirmed one whose slot is over) adds 5% of what was paid, valid for 180 days;
 * - a confirmed booking shows as "on the way" until it is played;
 * - cancelled, expired or rejected bookings earn nothing;
 * - coins used on a booking (`coins_used`) come off the balance, oldest-expiring
 *   coins first, while that booking is held, confirmed or completed.
 */

export const COIN_RATE = 0.05;
export const COIN_VALID_DAYS = 180;
/** Coins can pay for at most this share of a booking. */
export const COIN_MAX_SHARE = 0.5;
/** Days before expiry that the reminder goes out. */
export const EXPIRY_REMINDER_DAYS = 7;
/** Statuses where coins used on the booking stay spent. */
const SPENDING = new Set(["PENDING_PAYMENT", "CONFIRMED", "COMPLETED"]);
const DAY = 86_400_000;

type BookingLike = {
  id: string;
  status?: string | null;
  total_amount?: number | string | null;
  created_at?: string | null;
  coins_used?: number | string | null;
  venues?: { name?: string | null; locality?: string | null } | null;
  booking_items?: Array<{ start_at?: string | null; end_at?: string | null }> | null;
};

/** Coins from somewhere other than a game, such as an invite. `ready` is false while they're on the way. */
export type CoinBonus = { id: string; coins: number; title: string; at: string; ready: boolean };

export type WalletEntry = {
  id: string;
  kind: "earned" | "pending" | "expired" | "spent";
  coins: number;
  venueName: string;
  playedAt: string;
  expiresAt: string;
  /** From an invite, not a game: `venueName` then says what for. */
  bonus?: boolean;
};

export type WalletSummary = {
  balance: number;
  pending: number;
  lifetime: number;
  /** The soonest date some of the balance runs out, if any. */
  nextExpiry: { coins: number; date: string; daysLeft: number } | null;
  /** Coins still unspent, grouped by the day they expire (soonest first). */
  expiries: { date: string; coins: number; daysLeft: number }[];
  entries: WalletEntry[];
};

export function coinsFor(amount: number) {
  return Math.round(amount * COIN_RATE);
}

function playedAt(b: BookingLike) {
  return b.booking_items?.[0]?.start_at ?? b.created_at ?? new Date(0).toISOString();
}

export function buildWallet(bookings: BookingLike[], now = new Date(), bonuses: CoinBonus[] = []): WalletSummary {
  const entries: WalletEntry[] = [];

  for (const b of bookings) {
    const coins = coinsFor(Number(b.total_amount ?? 0));
    if (coins <= 0) continue;
    const played = playedAt(b);
    const expires = new Date(new Date(played).getTime() + COIN_VALID_DAYS * DAY).toISOString();
    const venueName = b.venues?.name ?? "PlayPort arena";

    const status = statusNow(b, now);
    if (status === "COMPLETED") {
      const kind = new Date(expires) < now ? "expired" : "earned";
      entries.push({ id: b.id, kind, coins, venueName, playedAt: played, expiresAt: expires });
    } else if (status === "CONFIRMED") {
      entries.push({ id: b.id, kind: "pending", coins, venueName, playedAt: played, expiresAt: expires });
    }
  }

  for (const x of bonuses) {
    const expires = new Date(new Date(x.at).getTime() + COIN_VALID_DAYS * DAY).toISOString();
    const kind = !x.ready ? "pending" : new Date(expires) < now ? "expired" : "earned";
    entries.push({ id: x.id, kind, coins: x.coins, venueName: x.title, playedAt: x.at, expiresAt: expires, bonus: true });
  }

  // Coins used on bookings, as their own activity rows.
  let spentTotal = 0;
  for (const b of bookings) {
    const used = Math.max(0, Math.round(Number(b.coins_used ?? 0)));
    if (!used || !SPENDING.has(b.status ?? "")) continue;
    spentTotal += used;
    entries.push({
      id: `${b.id}-spent`,
      kind: "spent",
      coins: used,
      venueName: b.venues?.name ?? "PlayPort arena",
      playedAt: playedAt(b),
      expiresAt: playedAt(b),
    });
  }

  entries.sort((a, b) => b.playedAt.localeCompare(a.playedAt));

  // Spend the oldest-expiring coins first; what's left is the balance.
  const earned = entries
    .filter((e) => e.kind === "earned")
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
    .map((e) => ({ ...e, left: e.coins }));
  let toSpend = spentTotal;
  for (const e of earned) {
    const take = Math.min(e.left, toSpend);
    e.left -= take;
    toSpend -= take;
  }
  const balance = earned.reduce((s, e) => s + e.left, 0);
  const pending = entries.filter((e) => e.kind === "pending").reduce((s, e) => s + e.coins, 0);
  const lifetime = entries.filter((e) => e.kind === "earned" || e.kind === "expired").reduce((s, e) => s + e.coins, 0);

  const byDay = new Map<string, number>();
  for (const e of earned) if (e.left > 0) byDay.set(e.expiresAt.slice(0, 10), (byDay.get(e.expiresAt.slice(0, 10)) ?? 0) + e.left);
  const expiries = [...byDay.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([day, coins]) => {
      const date = earned.find((e) => e.expiresAt.startsWith(day))!.expiresAt;
      const daysLeft = Math.max(0, Math.ceil((new Date(date).getTime() - now.getTime()) / DAY));
      return { date, coins, daysLeft };
    });
  const nextExpiry: WalletSummary["nextExpiry"] = expiries[0] ?? null;

  return { balance, pending, lifetime, nextExpiry, expiries, entries };
}

/** Most coins usable on a booking of `total` rupees. */
export function coinsUsable(balance: number, total: number) {
  return Math.max(0, Math.min(Math.floor(balance), Math.floor(total * COIN_MAX_SHARE)));
}
