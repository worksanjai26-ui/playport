import { describe, expect, it } from "vitest";
import { homePicks } from "@/lib/home-picks";
import type { VenueSummary } from "@/types";

const venue = (id: string, average_rating: number, total_bookings: number) =>
  ({ id, average_rating, total_bookings, review_count: 0 }) as VenueSummary;

describe("homePicks", () => {
  it("takes turns between best rated and most booked, without repeats", () => {
    const list = [venue("a", 4.9, 1), venue("b", 4.1, 90), venue("c", 4.8, 80), venue("d", 4.0, 5)];
    expect(homePicks(list, 3).map((v) => v.id)).toEqual(["a", "b", "c"]);
    expect(homePicks(list).map((v) => v.id).sort()).toEqual(["a", "b", "c", "d"]);
  });

  it("copes with no arenas", () => {
    expect(homePicks([])).toEqual([]);
  });
});
