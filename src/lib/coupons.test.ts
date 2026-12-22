import { describe, expect, it } from "vitest";
import { endsLabel, evaluateCoupon, findCoupon } from "./coupons";

const now = new Date("2026-12-22T10:00:00+05:30"); // Tue
const tue7pm = new Date("2026-12-22T19:00:00+05:30");
const sat7am = new Date("2026-12-26T07:00:00+05:30");

describe("evaluateCoupon", () => {
  it("explains a minimum that isn't met and how far off it is", () => {
    const r = evaluateCoupon(findCoupon("save100")!, { baseAmount: 800, startAt: tue7pm, categorySlug: "turf", now });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("Needs a booking above ₹999. Yours is ₹800.");
      expect(r.fix).toContain("Add ₹199 more");
      expect(r.progress).toEqual({ have: 800, need: 999 });
    }
  });
  it("applies flat and capped percent discounts", () => {
    expect(evaluateCoupon(findCoupon("SAVE100")!, { baseAmount: 1200, startAt: tue7pm, categorySlug: "turf", now })).toEqual({ ok: true, discount: 100 });
    expect(evaluateCoupon(findCoupon("WEEKEND25")!, { baseAmount: 2000, startAt: sat7am, categorySlug: "turf", now })).toEqual({ ok: true, discount: 300 });
  });
  it("names the rule for weekend-morning and sport-only offers", () => {
    const w = evaluateCoupon(findCoupon("WEEKEND25")!, { baseAmount: 2000, startAt: tue7pm, categorySlug: "turf", now });
    expect(w.ok).toBe(false);
    const g = evaluateCoupon(findCoupon("FORGE15")!, { baseAmount: 500, startAt: tue7pm, categorySlug: "turf", now });
    expect(g.ok || g.reason).toBe("Only works on gym bookings.");
  });
});

describe("endsLabel", () => {
  it("says when an offer ends in plain words", () => {
    expect(endsLabel(new Date("2026-12-22T23:59:00+05:30"), now)).toBe("Ends tonight at 11:59 PM");
    expect(endsLabel(new Date("2026-12-23T23:59:00+05:30"), now)).toBe("Ends tomorrow at 11:59 PM");
    expect(endsLabel(new Date("2026-12-26T23:59:00+05:30"), now)).toBe("Ends Sat at 11:59 PM");
    expect(endsLabel(new Date("2027-01-15T23:59:00+05:30"), now)).toBe("Ends 15 Jan");
  });
});
