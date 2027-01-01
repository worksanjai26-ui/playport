import { describe, expect, it } from "vitest";
import { cleanReferralCode, newReferralCode, referralBonuses } from "./referral";
import { buildWallet } from "./wallet";

describe("invite codes", () => {
  it("are random, and tidy back to themselves however they're typed", () => {
    const codes = new Set(Array.from({ length: 2000 }, newReferralCode));
    expect(codes.size).toBe(2000);
    for (const c of codes) {
      expect(c).toMatch(/^PLAY-[A-HJ-NP-Z2-9]{6}$/);
      expect(cleanReferralCode(` ${c.toLowerCase().replace("-", " ")} `)).toBe(c);
      expect(cleanReferralCode(c.slice(5))).toBe(c);
    }
  });
  it("turns away things that can't be a code", () => {
    for (const bad of ["", "PLAY-", "PLAY-SHARVAN", "ABC", "PLAY-7K4QZ0", "SAVE100"]) expect(cleanReferralCode(bad)).toBeNull();
  });
});

describe("invite coins", () => {
  const now = new Date("2027-01-20T00:00:00Z");
  const claim = { friend_id: "f", inviter_id: "me", friend_coins: 100, inviter_coins: 100, created_at: "2027-01-10T00:00:00Z" };
  const game = (start: string, end: string, status = "CONFIRMED") => ({ customer_id: "f", status, booking_items: [{ start_at: start, end_at: end }] });
  const wallet = (who: string, games: ReturnType<typeof game>[]) => buildWallet([], now, referralBonuses(who, [claim], games, now));

  it("pays the friend straight away", () => {
    expect(wallet("f", [])).toMatchObject({ balance: 100, pending: 0 });
  });
  it("pays the inviter only once the friend has played", () => {
    expect(wallet("me", [])).toMatchObject({ balance: 0, pending: 100 });
    expect(wallet("me", [game("2027-01-25T10:00:00Z", "2027-01-25T11:00:00Z")])).toMatchObject({ balance: 0, pending: 100 });
    expect(wallet("me", [game("2027-01-15T10:00:00Z", "2027-01-15T11:00:00Z", "CANCELLED")]).balance).toBe(0);
    expect(wallet("me", [game("2027-01-15T10:00:00Z", "2027-01-15T11:00:00Z")])).toMatchObject({ balance: 100, pending: 0 });
  });
  it("doesn't count games from before the code was used", () => {
    expect(wallet("me", [game("2027-01-05T10:00:00Z", "2027-01-05T11:00:00Z")]).balance).toBe(0);
  });
  it("pays once however many games the friend plays", () => {
    const w = wallet("me", [game("2027-01-18T10:00:00Z", "2027-01-18T11:00:00Z"), game("2027-01-15T10:00:00Z", "2027-01-15T11:00:00Z")]);
    expect(w.balance).toBe(100);
    expect(w.entries[0].playedAt).toBe("2027-01-15T11:00:00Z");
  });
});
