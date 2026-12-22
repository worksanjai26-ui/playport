import { describe, expect, it } from "vitest";
import { suggestCorrection } from "./forgiving";

const vocab = ["Turf", "Badminton", "Swimming", "Velachery", "Anna Nagar"];

describe("suggestCorrection", () => {
  it("fixes small typos", () => {
    expect(suggestCorrection("badmintn", vocab)).toBe("badminton");
    expect(suggestCorrection("velacheri turf", vocab)).toBe("velachery turf");
  });
  it("leaves correct words, prefixes and synonyms alone", () => {
    expect(suggestCorrection("turf", vocab)).toBeNull();
    expect(suggestCorrection("swim", vocab)).toBeNull();
    expect(suggestCorrection("football", vocab)).toBeNull();
  });
});
