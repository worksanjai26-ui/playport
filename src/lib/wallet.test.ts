import { describe, expect, it } from "vitest";
import { buildWallet } from "./wallet";

const b = (id: string, status: string, amount: number, start: string) => ({
  id,
  status,
  total_amount: amount,
  venues: { name: `Arena ${id}` },
  booking_items: [{ start_at: start }],
});

describe("buildWallet", () => {
  const now = new Date("2026-12-22T00:00:00Z");

  it("gives 5% back on completed games and holds confirmed ones as on the way", () => {
    const w = buildWallet(
      [
        b("a", "COMPLETED", 900, "2026-12-09T15:30:00Z"),
        b("b", "COMPLETED", 300, "2026-12-12T00:30:00Z"),
        b("c", "CONFIRMED", 1800, "2026-12-23T15:30:00Z"),
        b("d", "CANCELLED", 900, "2026-12-02T15:30:00Z"),
      ],
      now,
    );
    expect(w.balance).toBe(45 + 15);
    expect(w.pending).toBe(90);
    expect(w.entries.map((e) => e.id)).toEqual(["c", "b", "a"]);
    expect(w.nextExpiry?.coins).toBe(45);
  });

  it("drops coins older than 180 days from the balance", () => {
    const w = buildWallet([b("old", "COMPLETED", 1000, "2026-01-01T00:00:00Z")], now);
    expect(w.balance).toBe(0);
    expect(w.entries[0].kind).toBe("expired");
    expect(w.nextExpiry).toBeNull();
  });

  it("is empty with no bookings", () => {
    expect(buildWallet([], now)).toMatchObject({ balance: 0, pending: 0, entries: [] });
  });
});

describe("spending coins", () => {
  const now = new Date("2026-12-22T00:00:00Z");
  it("takes used coins off the balance, oldest-expiring first", () => {
    const w = buildWallet(
      [
        b("a", "COMPLETED", 1000, "2026-08-01T10:00:00Z"), // 50 coins, expires first
        b("b", "COMPLETED", 2000, "2026-11-01T10:00:00Z"), // 100 coins
        { ...b("c", "CONFIRMED", 900, "2026-12-30T10:00:00Z"), coins_used: 70 },
      ],
      now
    );
    expect(w.balance).toBe(80);
    expect(w.expiries).toEqual([expect.objectContaining({ coins: 80 })]);
    expect(w.entries.some((e) => e.kind === "spent" && e.coins === 70)).toBe(true);
  });
  it("gives coins back when the booking is cancelled", () => {
    const w = buildWallet(
      [b("a", "COMPLETED", 1000, "2026-11-01T10:00:00Z"), { ...b("c", "CANCELLED", 900, "2026-12-30T10:00:00Z"), coins_used: 40 }],
      now
    );
    expect(w.balance).toBe(50);
  });
  it("caps coins at half the booking", async () => {
    const { coinsUsable } = await import("./wallet");
    expect(coinsUsable(500, 600)).toBe(300);
    expect(coinsUsable(120, 600)).toBe(120);
  });
});
