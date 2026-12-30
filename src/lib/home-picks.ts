import type { VenueSummary } from "@/types";

/** Arenas for Home: the best rated and the most booked, taking turns, each arena once. */
export function homePicks(venues: VenueSummary[], count = 6): VenueSummary[] {
  const rated = [...venues].sort((a, b) => b.average_rating - a.average_rating || b.review_count - a.review_count);
  const booked = [...venues].sort((a, b) => b.total_bookings - a.total_bookings || b.review_count - a.review_count);
  const picks = new Set<VenueSummary>();
  for (let i = 0; i < venues.length && picks.size < count; i++) {
    picks.add(rated[i]);
    if (picks.size < count) picks.add(booked[i]);
  }
  return [...picks];
}
