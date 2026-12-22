import { describe, expect, it } from "vitest";
import { TAMIL_NADU_AREAS, areaLabel, suggestAreas } from "./tamil-nadu-areas";

describe("suggestAreas", () => {
  it("puts names that start with the text first", () => {
    expect(suggestAreas("ve")[0].name).toBe("Velachery");
  });
  it("finds areas by PIN code", () => {
    expect(suggestAreas("600042").map((a) => a.name)).toEqual(["Velachery"]);
    expect(suggestAreas("641").every((a) => a.pin.startsWith("641"))).toBe(true);
  });
  it("ignores dots and spaces", () => {
    expect(suggestAreas("tnagar")[0].name).toBe("T. Nagar");
  });
  it("returns nothing for empty text", () => {
    expect(suggestAreas("  ")).toEqual([]);
  });
  it("lists a city and then its areas", () => {
    const found = suggestAreas("coimbatore");
    expect(found[0].name).toBe("Coimbatore");
    expect(found.slice(1).every((a) => a.city === "Coimbatore" || a.district === "Coimbatore")).toBe(true);
  });
  it("knows other spellings", () => {
    expect(suggestAreas("trichy")[0].name).toBe("Tiruchirappalli");
    expect(suggestAreas("tuticorin")[0].name).toBe("Thoothukudi");
  });
  it("keeps the same area name apart in different cities", () => {
    const annaNagars = TAMIL_NADU_AREAS.filter((a) => a.name === "Anna Nagar").map((a) => a.city);
    expect(annaNagars).toEqual(["Chennai", "Madurai"]);
  });
  it("labels areas, towns and cities", () => {
    expect(areaLabel(suggestAreas("velach")[0])).toBe("Velachery, Chennai, Tamil Nadu");
    expect(areaLabel(suggestAreas("pollachi")[0])).toBe("Pollachi, Coimbatore district, Tamil Nadu");
    expect(areaLabel(suggestAreas("madurai")[0])).toBe("Madurai, Tamil Nadu");
  });
  it("has a 6-digit Tamil Nadu PIN and a point inside the state for every place", () => {
    for (const a of TAMIL_NADU_AREAS) {
      expect(a.pin, a.name).toMatch(/^6\d{5}$/);
      expect(a.lat, a.name).toBeGreaterThan(8);
      expect(a.lat, a.name).toBeLessThan(13.6);
      expect(a.lng, a.name).toBeGreaterThan(76.2);
      expect(a.lng, a.name).toBeLessThan(80.4);
    }
  });
});
