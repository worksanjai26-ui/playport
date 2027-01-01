/** Games that make a full month on the Home play streak tile. */
export const STREAK_GOAL = 4;

type BookingLike = { status?: string | null; booking_items?: Array<{ start_at?: string | null }> | null };

const month = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" });

/** Statuses of a game that went ahead. Bookings stay CONFIRMED after they are played, so both count. */
const PLAYED = new Set(["CONFIRMED", "COMPLETED"]);

/** Games played so far this month, by Chennai time. Cancelled and upcoming bookings don't count. */
export function gamesThisMonth(bookings: BookingLike[], now = new Date()) {
  const current = month.format(now);
  return bookings.filter((b) => {
    const at = b.booking_items?.[0]?.start_at;
    return PLAYED.has(b.status ?? "") && at && new Date(at) <= now && month.format(new Date(at)) === current;
  }).length;
}

/** The line under the count. */
export function streakNote(games: number) {
  const left = STREAK_GOAL - games;
  if (games === 0) return `Play ${STREAK_GOAL} games this month`;
  if (left > 0) return `${left} more to go this month`;
  return "You hit your goal this month";
}
