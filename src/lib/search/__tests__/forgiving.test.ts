import { describe, expect, it } from "vitest";
import { forgivingFilter, forgivingScore } from "@/lib/search/forgiving";

const venues = [
  { name: "Marina Kickoff Turf Arena", locality: "Velachery", category: "Turf" },
  { name: "Anna Nagar Shuttle Pavilion", locality: "Anna Nagar", category: "Badminton" },
  { name: "Adyar BlueWave Aquatics Centre", locality: "Adyar", category: "Swimming" },
];
const find = (q: string) => forgivingFilter(venues, q, (v) => [v.name, v.locality, v.category]).map((v) => v.name);

describe("forgiving search", () => {
  it("ignores case and punctuation", () => {
    expect(find("MARINA, kickoff!")).toEqual(["Marina Kickoff Turf Arena"]);
  });
  it("accepts small typos", () => {
    expect(find("badmintn")).toEqual(["Anna Nagar Shuttle Pavilion"]);
    expect(find("velachery turff")).toEqual(["Marina Kickoff Turf Arena"]);
  });
  it("matches prefixes and synonyms", () => {
    expect(find("swim")).toEqual(["Adyar BlueWave Aquatics Centre"]);
    expect(find("football")).toEqual(["Marina Kickoff Turf Arena"]);
    expect(find("pool")).toEqual(["Adyar BlueWave Aquatics Centre"]);
  });
  it("returns nothing for unrelated words", () => {
    expect(forgivingScore("zzzz", "Marina Kickoff")).toBe(0);
  });
});
