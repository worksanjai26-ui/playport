type Playable = {
  status?: string | null;
  booking_items?: Array<{ start_at?: string | null; end_at?: string | null }> | null;
};

/**
 * The booking's status once time is taken into account. The database keeps a paid
 * booking CONFIRMED after the game, so a confirmed booking whose slot is over
 * counts as COMPLETED. Coins, ratings, the play streak and the Completed tab all use this.
 */
export function statusNow(b: Playable, now = new Date()) {
  const slot = b.booking_items?.[0];
  const over = slot?.end_at ?? slot?.start_at;
  return b.status === "CONFIRMED" && over && new Date(over) <= now ? "COMPLETED" : b.status;
}
