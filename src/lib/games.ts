import type { Game } from "@/types";

/**
 * Open games: a player who has paid for a booking publishes it, and others join.
 * The rules here are shared by the screens and the server (and mirrored in migration 0010).
 */

/** What can be played at each kind of arena. A turf is used for football or cricket, so the host picks. */
const SPORTS_BY_CATEGORY: Record<string, string[]> = {
  turf: ["Football", "Cricket"],
  badminton: ["Badminton"],
  tennis: ["Tennis"],
  swimming: ["Swimming"],
  bowling: ["Bowling"],
  gaming: ["Gaming"],
  gym: ["Workout"],
};
export const sportsAt = (categorySlug: string): string[] => SPORTS_BY_CATEGORY[categorySlug] ?? ["Meet-up"];

/** Players, counting the host, that a sport usually needs. The host can change it. */
export const USUAL_PLAYERS: Record<string, number> = { Football: 14, Cricket: 12, Badminton: 4, Tennis: 4, Bowling: 6 };
export const MIN_PLAYERS = 2;
/** Fewest players worth opening a game for: 3 a side on a turf, otherwise 2. */
export const fewestPlayers = (sport: string, places: number) => Math.min(places, ["Football", "Cricket"].includes(sport) ? 6 : MIN_PLAYERS);
/** What people call the place: "View turf", "View arena". */
export const placeWord = (sport: string) => (["Football", "Cricket"].includes(sport) ? "turf" : "arena");
export const MAX_PLAYERS = 30;
export const MAX_NAME = 40;

// Each kind of formatter is made once and kept: making one is slow, and a list of games needs many.
const formats = new Map<string, Intl.DateTimeFormat>();
function part(at: string, options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify(options);
  let format = formats.get(key);
  if (!format) formats.set(key, (format = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", ...options })));
  return format.format(new Date(at));
}

/** "6 PM", "6:30 PM" */
export const gameTime = (at: string) =>
  part(at, { hour: "numeric", minute: "2-digit", hour12: true }).replace(":00", "").replace(/\s+/g, " ");
/** "Sun 6 PM" */
export const gameWhen = (at: string) => `${part(at, { weekday: "short" })} ${gameTime(at)}`;
/** "Sun, 3 Jan" */
export const gameDate = (at: string) =>
  `${part(at, { weekday: "short" })}, ${part(at, { day: "numeric" })} ${part(at, { month: "short" })}`;

/** The group chat's first name, e.g. "Football, Sun 6 PM". Players can change it. */
export const gameName = (sport: string, startAt: string) => `${sport}, ${gameWhen(startAt)}`;

/** One player's share when every place is filled, rounded up to a whole rupee. */
export const shareOf = (game: Pick<Game, "total_cost" | "spots">) => Math.ceil(game.total_cost / game.spots);

export const spotsLeft = (game: Pick<Game, "spots" | "players">) => Math.max(0, game.spots - game.players.length);

/** Why this player can't join, or null when they can. */
export function whyCantJoin(game: Game, userId: string, now = Date.now()): string | null {
  if (game.status === "CANCELLED") return "The host cancelled this game.";
  if (new Date(game.start_at).getTime() <= now) return "This game has already started.";
  if (game.players.some((p) => p.id === userId)) return "You're already in this game.";
  if (spotsLeft(game) === 0) return "This game is full.";
  return null;
}

/** Why this player can't leave, or null when they can. */
export function whyCantLeave(game: Game, userId: string, now = Date.now()): string | null {
  if (game.host_id === userId) return "You're the host. Cancel the game instead.";
  if (!game.players.some((p) => p.id === userId)) return "You're not in this game.";
  if (new Date(game.start_at).getTime() <= now) return "This game has already started.";
  return null;
}

/** The date in Chennai, `offset` days from today, as "2027-01-03". */
export const istDate = (offset = 0, now = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(now + offset * 86_400_000));
