import { describe, expect, it } from "vitest";
import { feedHref, feedLabel } from "./feed-link";

const base = { kind: "SPORTS_UPDATE" as const, cta_label: "See more", cta_href: "/explore", venue_slug: null, promo_code: null };

describe("feedHref", () => {
  it("sends an offer with an arena to that arena's booking box", () => {
    const offer = { ...base, kind: "OFFER" as const, cta_label: "Claim & Explore", cta_href: "/explore?sort=popular", venue_slug: "marina", promo_code: "PLAY200" };
    expect(feedHref(offer)).toBe("/venues/marina#book");
    expect(feedLabel(offer)).toBe("Claim & Book");
  });
  it("keeps a link that already opens an arena", () => {
    expect(feedHref({ ...base, cta_href: "/venues/adyar", venue_slug: "other" })).toBe("/venues/adyar");
  });
  it("opens the arena of an update that names one", () => {
    expect(feedHref({ ...base, venue_slug: "guindy" })).toBe("/venues/guindy");
  });
  it("keeps Explore for items with no arena", () => {
    expect(feedHref(base)).toBe("/explore");
    expect(feedLabel({ ...base, cta_label: "Explore Arenas" })).toBe("Explore Arenas");
  });
});
