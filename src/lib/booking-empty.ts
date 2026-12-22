/** What each bookings tab will hold, for its empty state. */
export const BOOKING_EMPTY: Record<string, { title: string; body: string }> = {
  upcoming: {
    title: "No games coming up",
    body: "Slots you book show up here with the time, court and booking ref.",
  },
  pending: {
    title: "Nothing waiting",
    body: "Bookings waiting for payment or an arena's approval show up here.",
  },
  completed: {
    title: "No games played yet",
    body: "After you play, your games land here so you can rate them and book again.",
  },
  cancelled: {
    title: "No cancelled bookings",
    body: "If you or an arena cancels a slot, it shows up here.",
  },
};
