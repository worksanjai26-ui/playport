import { describe, expect, it } from "vitest";
import { fewestPlayers, gameName, shareOf, sportsAt, spotsLeft, whyCantJoin, whyCantLeave } from "@/lib/games";
import { inviteFor, placesPaidFor, toInviteBooking } from "@/lib/invites";
import { sampleBookings } from "@/lib/sample-bookings";
import { sampleGames } from "@/lib/sample-games";
import { hostGameSchema } from "@/lib/validations";

const NOW = new Date("2026-12-31T12:00:00+05:30").getTime();
const [game] = sampleGames(NOW);
const you = { id: "you", name: "You", username: null, avatar_url: null };

describe("games", () => {
  it("lets a turf host pick football or cricket", () => {
    expect(sportsAt("turf")).toEqual(["Football", "Cricket"]);
    expect(sportsAt("badminton")).toEqual(["Badminton"]);
    expect(sportsAt("something-new")).toHaveLength(1);
  });

  it("names the chat after the sport, day and time in Chennai", () => {
    expect(gameName("Football", "2027-01-03T12:30:00Z")).toBe("Football, Sun 6 PM");
    expect(gameName("Cricket", "2027-01-02T02:00:00Z")).toBe("Cricket, Sat 7:30 AM");
  });

  it("splits the cost over every place, rounded up", () => {
    expect(shareOf({ total_cost: 1700, spots: 10 })).toBe(170);
    expect(shareOf({ total_cost: 1000, spots: 3 })).toBe(334);
  });

  it("only lets players into open games with a place left", () => {
    expect(whyCantJoin(game, "you", NOW)).toBeNull();
    expect(whyCantJoin({ ...game, players: [...game.players, you] }, "you", NOW)).toMatch(/already in/);
    expect(whyCantJoin({ ...game, spots: game.players.length }, "you", NOW)).toMatch(/full/);
    expect(whyCantJoin({ ...game, status: "CANCELLED" }, "you", NOW)).toMatch(/cancelled/);
    expect(whyCantJoin(game, "you", new Date(game.start_at).getTime())).toMatch(/started/);
  });

  it("lets players leave until the game starts, but not the host", () => {
    const joined = { ...game, players: [...game.players, you] };
    expect(whyCantLeave(joined, "you", NOW)).toBeNull();
    expect(whyCantLeave(joined, "you", new Date(game.start_at).getTime())).toMatch(/started/);
    expect(whyCantLeave(game, game.host_id, NOW)).toMatch(/Cancel the game/);
  });

  it("keeps sample games in the future with a place left", () => {
    const games = sampleGames(NOW);
    expect(games).toHaveLength(4);
    for (const g of games) {
      expect(new Date(g.start_at).getTime()).toBeGreaterThan(NOW);
      expect(spotsLeft(g)).toBeGreaterThan(0);
      expect(g.players[0].id).toBe(g.host_id);
    }
  });

  it("refuses a game with too few or too many players", () => {
    const base = { bookingId: "b", sport: "Football", spots: 10 };
    expect(hostGameSchema.safeParse(base).success).toBe(true);
    expect(hostGameSchema.safeParse({ ...base, spots: 1 }).success).toBe(false);
    expect(hostGameSchema.safeParse({ ...base, spots: 31 }).success).toBe(false);
  });

  it("only lets a paid booking that hasn't started have an invite", () => {
    const [turf] = sampleBookings(NOW);
    expect(toInviteBooking(turf, NOW)).toMatchObject({ paid: 1630, places: 14, categorySlug: "turf" });
    for (const status of ["PENDING_PAYMENT", "PENDING_APPROVAL", "CANCELLED", "COMPLETED"]) {
      expect(toInviteBooking({ ...turf, status }, NOW)).toBeNull();
    }
    expect(toInviteBooking(turf, new Date(turf.booking_items[0].start_at).getTime())).toBeNull();
  });

  it("offers only the places that were paid for", () => {
    expect(placesPaidFor("HOURLY", 14, 2)).toBe(14);
    expect(placesPaidFor("HOURLY", 50, 2)).toBe(30);
    expect(placesPaidFor("PER_PERSON", 20, 3)).toBe(3);
    expect(placesPaidFor("DAILY_PASS", 30, 2)).toBe(1);
  });

  it("asks for enough players for the sport, but never more than the booking holds", () => {
    expect(fewestPlayers("Football", 14)).toBe(6);
    expect(fewestPlayers("Football", 4)).toBe(4);
    expect(fewestPlayers("Badminton", 4)).toBe(2);
  });

  it("shows the published invite on its booking, and lets a cancelled one be published again", () => {
    const [turf] = sampleBookings(NOW);
    const mine = { ...game, booking_id: turf.id };
    expect(inviteFor(turf, [mine], NOW)).toMatchObject({ booking: null, game: { id: game.id } });
    expect(inviteFor(turf, [{ ...mine, status: "CANCELLED" }], NOW)?.booking?.id).toBe(turf.id);
  });
});
