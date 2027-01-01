import type { CoinBonus } from "@/lib/wallet";
import { statusNow } from "@/lib/played";

/** Refer a friend: what each side gets, and the shape of an invite code. */
export const REFERRAL = {
  /** Coins the inviter gets once the friend finishes their first paid game. */
  youGet: 100,
  /** Coins the friend gets as soon as they use the code. */
  friendGets: 100,
};

// No 0, 1, I or O, so a code is easy to read out and type.
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A new random code such as PLAY-7K4QZ2. The database makes sure no two players share one. */
export function newReferralCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `PLAY-${Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join("")}`;
}

/** Tidies a typed code: any case, with or without "PLAY-" and spaces. Null if it can't be a code. */
export function cleanReferralCode(raw: string): string | null {
  const typed = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const code = typed.length === 10 && typed.startsWith("PLAY") ? typed.slice(4) : typed;
  return code.length === 6 && [...code].every((c) => LETTERS.includes(c)) ? `PLAY-${code}` : null;
}

export type ReferralClaim = {
  friend_id: string;
  inviter_id: string;
  friend_coins: number;
  inviter_coins: number;
  created_at: string;
};

type FriendBooking = {
  customer_id: string;
  status?: string | null;
  booking_items?: Array<{ start_at?: string | null; end_at?: string | null }> | null;
};

/**
 * One account's coins from invites. Using a friend's code pays straight away; inviting
 * someone pays when the first game they play after joining with the code is over.
 */
export function referralBonuses(userId: string, claims: ReferralClaim[], friendBookings: FriendBooking[], now = new Date()): CoinBonus[] {
  return claims.map((c) => {
    if (c.friend_id === userId) {
      return { id: "invite-used", coins: c.friend_coins, title: "Joined with an invite code", at: c.created_at, ready: true };
    }
    const played = friendBookings
      .filter((b) => b.customer_id === c.friend_id && statusNow(b, now) === "COMPLETED")
      .map((b) => b.booking_items?.[0])
      .flatMap((slot) => (slot?.start_at && new Date(slot.start_at) >= new Date(c.created_at) ? [slot.end_at ?? slot.start_at] : []))
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];
    return {
      id: `invite-${c.friend_id}`,
      coins: c.inviter_coins,
      title: "Friend joined with your code",
      at: played ?? c.created_at,
      ready: Boolean(played),
    };
  });
}
