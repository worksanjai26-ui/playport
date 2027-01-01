import { describe, expect, it } from "vitest";
import { bookingFees, countBookings } from "@/lib/fees";

describe("booking fees", () => {
  it("adds only the 5% platform fee on a new player's first 3 bookings", () => {
    for (const past of [0, 1, 2]) expect(bookingFees(1200, past)).toEqual({ convenience: 0, platform: 60, total: 60 });
  });

  it("adds the ₹10 convenience fee from the 4th booking", () => {
    expect(bookingFees(1200, 3)).toEqual({ convenience: 10, platform: 60, total: 70 });
    expect(bookingFees(1200, 40).total).toBe(70);
  });

  it("keeps the platform fee in whole rupees", () => {
    expect(bookingFees(450, 0).platform).toBe(23);
  });

  it("counts only bookings that went through", () => {
    const statuses = ["CONFIRMED", "COMPLETED", "PENDING_APPROVAL", "CANCELLED", "EXPIRED", "PENDING_PAYMENT", null];
    expect(countBookings(statuses.map((status) => ({ status })))).toBe(3);
  });
});
