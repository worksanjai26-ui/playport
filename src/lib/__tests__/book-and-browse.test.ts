import { describe, expect, it } from "vitest";
import { explainBookingError } from "@/lib/booking-error";
import { clampPlayers, playerLimits } from "@/lib/players";
import { SAMPLE_CATEGORIES, SAMPLE_CHENNAI_VENUES } from "@/lib/sample-data";
import { seeAllList, seeAllTitle } from "@/lib/see-all";
import { sortVenues } from "@/lib/venue-sort";
import { CANCEL_AT, letGoDeletes, slideWay } from "@/lib/voice-slide";
import { createBookingSchema, profilePhotoSchema } from "@/lib/validations";
import { calculateBookingPrice } from "@/services/pricing.service";
import { withStarterDetails } from "@/services/venue.service";

describe("peak price", () => {
  it("starts on the hour when the database writes times with seconds", () => {
    const rule = { ...SAMPLE_CHENNAI_VENUES[0].pricing_rules[0], peak_start_time: "18:00:00", peak_end_time: "22:00:00" };
    const at = (h: string) => new Date(`2026-12-09T${h}:00:00+05:30`);
    expect(calculateBookingPrice({ rule, startAt: at("18"), endAt: at("19") }).is_peak).toBe(true);
    expect(calculateBookingPrice({ rule, startAt: at("17"), endAt: at("18") }).is_peak).toBe(false);
  });
});

describe("players", () => {
  it("is 4 to 15 on a big court", () => {
    expect(playerLimits(30)).toEqual({ min: 4, max: 15 });
    expect(clampPlayers(2, 30)).toBe(4);
    expect(clampPlayers(40, 30)).toBe(15);
  });
  it("never goes over what a small court holds", () => {
    expect(playerLimits(1)).toEqual({ min: 1, max: 1 });
    expect(playerLimits(6)).toEqual({ min: 4, max: 6 });
  });
  it("refuses more than 15 on the server too", () => {
    const booking = {
      venueId: SAMPLE_CHENNAI_VENUES[0].id,
      resourceId: SAMPLE_CHENNAI_VENUES[0].resources[0].id,
      pricingRuleId: SAMPLE_CHENNAI_VENUES[0].pricing_rules[0].id,
      startAt: "2026-12-10T12:30:00.000Z",
      endAt: "2026-12-10T13:30:00.000Z",
      idempotencyKey: "req-12345678",
    };
    expect(createBookingSchema.safeParse({ ...booking, participantCount: 15 }).success).toBe(true);
    expect(createBookingSchema.safeParse({ ...booking, participantCount: 16 }).success).toBe(false);
  });
});

describe("booking errors", () => {
  it("says the slot was taken only when it was", () => {
    expect(explainBookingError('conflicting key value violates exclusion constraint "x"', 409).kind).toBe("slot");
    expect(explainBookingError("Selected resource is unavailable or inactive", 409).kind).toBe("closed");
    expect(explainBookingError("Booking start is in the past", 409).kind).toBe("past");
    expect(explainBookingError("something else", 409).kind).toBe("generic");
    expect(explainBookingError(undefined, 401).kind).toBe("signin");
  });
});

describe("sorting and See all", () => {
  it("puts the lowest price first and the highest last", () => {
    const prices = sortVenues(SAMPLE_CHENNAI_VENUES, "price_asc").map((v) => v.starting_price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(sortVenues(SAMPLE_CHENNAI_VENUES, "price_desc")[0].starting_price).toBe(prices.at(-1));
  });
  it("has a page for every sport, all, offers and nearby, and no others", () => {
    for (const c of SAMPLE_CATEGORIES) {
      const list = seeAllList(c.slug, SAMPLE_CATEGORIES);
      expect(SAMPLE_CHENNAI_VENUES.some((v) => list?.keep(v))).toBe(true);
    }
    for (const slug of ["all", "offers", "nearby"]) expect(seeAllList(slug, [])).not.toBeNull();
    expect(seeAllList("constructor", SAMPLE_CATEGORIES)).toBeNull();
    expect(seeAllTitle("turf")).toBe("Turf");
  });
});

describe("sliding the microphone", () => {
  it("keeps deleting when a slide left drifts up", () => {
    let way = slideWay(-14, -6, null);
    expect(way).toBe("left");
    way = slideWay(-50, -60, way);
    expect(way).toBe("left");
    expect(letGoDeletes(-50, way)).toBe(true);
  });
  it("locks on a slide up that began a little to the left", () => {
    let way = slideWay(-12, -8, null);
    expect(way).toBe("left");
    way = slideWay(-18, -40, way);
    expect(way).toBe("up");
    expect(slideWay(-25, -60, way)).toBe("up");
  });
  it("still locks on a slide up, and can start over", () => {
    expect(slideWay(-4, -20, null)).toBe("up");
    expect(slideWay(-2, -3, "left")).toBeNull();
    expect(letGoDeletes(-CANCEL_AT, "up")).toBe(false);
  });
});

describe("starter arenas kept in the database", () => {
  it("never share a court or price with another arena", () => {
    for (const key of ["resources", "pricing_rules"] as const) {
      const ids = SAMPLE_CHENNAI_VENUES.flatMap((v) => v[key].map((x) => x.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  const starter = SAMPLE_CHENNAI_VENUES.find((v) => v.original_price)!;
  const row = { ...starter, images: ["/images/venues/turf.svg"], amenities: [], resources: [], pricing_rules: [], operating_hours: [], reviews: [], original_price: undefined };
  it("get their photos, courts and offer back", () => {
    expect(withStarterDetails(row, null)).toMatchObject({ images: starter.images, resources: starter.resources, original_price: starter.original_price });
  });
  it("drop the offer once the price was changed", () => {
    expect(withStarterDetails({ ...row, starting_price: 999 }, null)).toMatchObject({ starting_price: 999, original_price: null });
  });
  it("leave real arenas alone", () => {
    const real = { ...row, is_sample: false };
    expect(withStarterDetails(real, null)).toBe(real);
  });
});

describe("profile photo on its own", () => {
  it("takes an uploaded photo or nothing, not any address", () => {
    expect(profilePhotoSchema.safeParse({ avatarUrl: "/api/storage/file/abc" }).success).toBe(true);
    expect(profilePhotoSchema.safeParse({ avatarUrl: null }).success).toBe(true);
    expect(profilePhotoSchema.safeParse({ avatarUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});
