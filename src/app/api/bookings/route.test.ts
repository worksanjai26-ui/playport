import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

/** A pretend database: how many past bookings the player has, and what gets saved on the held one. */
const db = vi.hoisted(() => ({ past: 0 as number | null, saved: [] as Record<string, unknown>[], held: vi.fn() }));

vi.mock("@/services/auth.service", () => ({ getAuthenticatedUser: async () => ({ userId: "u1", roles: ["CUSTOMER"] }), hasRole: () => false }));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/services/referral.service", () => ({ getReferralBonuses: async () => [] }));
vi.mock("@/services/booking.service", () => ({ createBookingHold: db.held, getCustomerBookings: async () => [] }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from: () => {
      let result: Record<string, unknown> = { data: null, error: null };
      const query: Record<string, unknown> = {
        select: (_: string, o?: { head?: boolean }) => {
          if (o?.head) result = { count: db.past, error: db.past === null ? { message: "down" } : null };
          return query;
        },
        update: (row: Record<string, unknown>) => {
          db.saved.push(row);
          result = { data: [{ id: "b1" }], error: null };
          return query;
        },
        eq: () => query,
        in: () => query,
        maybeSingle: async () => ({ data: { price_breakdown: { pricing_model: "HOURLY" }, categories: { slug: "turf" } }, error: null }),
        then: (done: (r: unknown) => unknown) => Promise.resolve(result).then(done),
      };
      return query;
    },
  }),
}));

import { POST } from "./route";

const id = "11111111-1111-4111-8111-111111111111";
async function book() {
  const body = { venueId: id, resourceId: id, pricingRuleId: id, startAt: "2030-01-09T13:30:00.000Z", endAt: "2030-01-09T14:30:00.000Z", participantCount: 4, idempotencyKey: "web-test-key-1" };
  const res = await POST(new Request("http://localhost/api/bookings", { method: "POST", body: JSON.stringify(body) }) as NextRequest);
  return { status: res.status, data: await res.json() };
}

describe("fees on a new booking", () => {
  beforeEach(() => {
    db.saved = [];
    db.held.mockReset().mockImplementation(async () => ({ booking_id: "b1", booking_reference: "PP-1", base_amount: "1200.00", fees_amount: "29.50", total_amount: "1229.50" }));
  });

  it("charges a new player the slot and the 5% platform fee", async () => {
    db.past = 2;
    const { status, data } = await book();
    expect(status).toBe(201);
    expect(data.booking).toMatchObject({ fees_amount: 60, total_amount: 1260 });
    expect(db.saved[0]).toMatchObject({ fees_amount: 60, total_amount: 1260, price_breakdown: { pricing_model: "HOURLY", convenience_fee: 0, platform_fee: 60 } });
  });

  it("adds the ₹10 convenience fee from the 4th booking", async () => {
    db.past = 3;
    expect((await book()).data.booking.total_amount).toBe(1270);
  });

  it("holds nothing when it can't work out the price", async () => {
    db.past = null;
    expect((await book()).status).toBe(409);
    expect(db.held).not.toHaveBeenCalled();
  });
});
