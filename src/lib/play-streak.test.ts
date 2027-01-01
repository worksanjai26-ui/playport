import { describe, expect, it } from "vitest";
import { gamesThisMonth, streakNote } from "./play-streak";

const now = new Date("2027-01-20T12:00:00Z");
const game = (start_at: string, status = "COMPLETED") => ({ status, booking_items: [{ start_at }] });

describe("gamesThisMonth", () => {
  it("counts only games played this month", () => {
    expect(
      gamesThisMonth(
        [
          game("2027-01-05T12:00:00Z"),
          game("2026-12-20T12:00:00Z"),
          game("2027-01-06T12:00:00Z", "CANCELLED"),
          game("2027-01-08T12:00:00Z", "CONFIRMED"),
          game("2027-01-25T12:00:00Z", "CONFIRMED"),
          { status: "COMPLETED", booking_items: [] },
        ],
        now,
      ),
    ).toBe(2);
  });

  it("starts the month at midnight in Chennai", () => {
    expect(gamesThisMonth([game("2026-12-31T19:00:00Z")], now)).toBe(1);
    expect(gamesThisMonth([game("2026-12-31T18:00:00Z")], now)).toBe(0);
  });
});

describe("streakNote", () => {
  it("says what is left", () => {
    expect(streakNote(0)).toBe("Play 4 games this month");
    expect(streakNote(2)).toBe("2 more to go this month");
    expect(streakNote(3)).toBe("1 more to go this month");
    expect(streakNote(6)).toBe("You hit your goal this month");
  });
});
