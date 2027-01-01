import { describe, expect, it } from "vitest";
import { statusNow } from "./played";
import { buildWallet } from "./wallet";

const now = new Date("2027-01-10T12:00:00Z");
const slot = (status: string, start_at: string, end_at?: string) => ({ status, booking_items: [{ start_at, end_at }] });

describe("statusNow", () => {
  it("completes a confirmed game once it is over", () => {
    expect(statusNow(slot("CONFIRMED", "2027-01-10T10:00:00Z", "2027-01-10T11:00:00Z"), now)).toBe("COMPLETED");
    expect(statusNow(slot("CONFIRMED", "2027-01-10T10:00:00Z"), now)).toBe("COMPLETED");
  });

  it("leaves games still being played or to come", () => {
    expect(statusNow(slot("CONFIRMED", "2027-01-10T11:30:00Z", "2027-01-10T12:30:00Z"), now)).toBe("CONFIRMED");
    expect(statusNow(slot("CONFIRMED", "2027-01-11T10:00:00Z", "2027-01-11T11:00:00Z"), now)).toBe("CONFIRMED");
    expect(statusNow({ status: "CONFIRMED", booking_items: [] }, now)).toBe("CONFIRMED");
  });

  it("never completes a booking that wasn't paid, or was cancelled", () => {
    for (const s of ["PENDING_PAYMENT", "PENDING_APPROVAL", "CANCELLED", "EXPIRED", "REJECTED"]) {
      expect(statusNow(slot(s, "2027-01-09T10:00:00Z", "2027-01-09T11:00:00Z"), now)).toBe(s);
    }
  });
});

describe("coins after a game", () => {
  it("moves from on the way to the balance when the game ends", () => {
    const b = { id: "a", total_amount: 1000, ...slot("CONFIRMED", "2027-01-10T10:00:00Z", "2027-01-10T11:00:00Z") };
    expect(buildWallet([b], new Date("2027-01-10T10:30:00Z"))).toMatchObject({ balance: 0, pending: 50 });
    expect(buildWallet([b], now)).toMatchObject({ balance: 50, pending: 0 });
  });
});
