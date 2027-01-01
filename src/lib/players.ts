/** How many players a booking can be for. */
export const MIN_BOOKING_PLAYERS = 4;
export const MAX_BOOKING_PLAYERS = 15;

/** The same limits for one court: a court for fewer people never lets in more than it holds. */
export function playerLimits(capacity: number) {
  const cap = Math.max(1, capacity);
  return { min: Math.min(MIN_BOOKING_PLAYERS, cap), max: Math.min(MAX_BOOKING_PLAYERS, cap) };
}

export function clampPlayers(players: number, capacity: number) {
  const { min, max } = playerLimits(capacity);
  return Math.min(max, Math.max(min, Math.round(players) || min));
}
