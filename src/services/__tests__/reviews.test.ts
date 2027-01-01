import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  booking: null as Record<string, unknown> | null,
  filters: {} as Record<string, unknown>,
  saved: [] as Record<string, unknown>[],
}));

vi.mock("@/services/auth.service", () => ({ getAuthenticatedUser: async () => ({ userId: "me" }) }));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: async () => {
    const query = {
      select: () => query,
      eq: (column: string, value: unknown) => {
        db.filters[column] = value;
        return query;
      },
      maybeSingle: async () => ({ data: db.booking }),
    };
    return { from: () => query };
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from: () => ({
      insert: async (row: Record<string, unknown>) => {
        db.saved.push(row);
        return { error: null };
      },
    }),
  }),
}));

import { POST } from "@/app/api/reviews/route";

const rate = () =>
  POST(
    new Request("http://localhost/api/reviews", {
      method: "POST",
      body: JSON.stringify({ bookingId: "b1", venueId: "some-other-arena", rating: 5 }),
    }),
  );
const slot = (hours: number) => {
  const end = Date.now() + hours * 3_600_000;
  return [{ start_at: new Date(end - 3_600_000).toISOString(), end_at: new Date(end).toISOString() }];
};

describe("rating a game", () => {
  beforeEach(() => {
    db.booking = null;
    db.filters = {};
    db.saved = [];
  });

  it("saves a rating for a paid game that is over, on the arena that was booked", async () => {
    db.booking = { status: "CONFIRMED", venue_id: "arena-1", booking_items: slot(-1) };
    expect((await rate()).status).toBe(200);
    expect(db.filters).toEqual({ id: "b1", customer_id: "me" });
    expect(db.saved).toMatchObject([{ booking_id: "b1", venue_id: "arena-1", customer_id: "me", rating: 5 }]);
  });

  it("refuses a game still to come, a cancelled one, and someone else's", async () => {
    const refused = [
      { status: "CONFIRMED", venue_id: "arena-1", booking_items: slot(5) },
      { status: "CANCELLED", venue_id: "arena-1", booking_items: slot(-1) },
      null,
    ];
    for (const booking of refused) {
      db.booking = booking;
      expect((await rate()).status).toBe(403);
    }
    expect(db.saved).toEqual([]);
  });
});
