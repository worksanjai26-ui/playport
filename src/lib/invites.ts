import { MAX_PLAYERS } from "@/lib/games";
import type { Game } from "@/types";

/**
 * Inviting players: only someone who has paid for a booking can publish a game, and the game is
 * always that booking (same arena, court, time and price). Mirrored in migration 0012.
 */
export interface InviteBooking {
  id: string;
  venueId: string;
  venueName: string;
  venueSlug?: string;
  categorySlug: string;
  court: string;
  start_at: string;
  end_at: string;
  paid: number;
  /** Most players the booking covers, counting the host. */
  places: number;
}

/** The parts of a booking row this needs. */
export interface BookingRow {
  id: string;
  venue_id?: string;
  status: string;
  total_amount: number | string;
  participant_count?: number;
  price_breakdown?: { pricing_model?: string } | null;
  venues?: { name?: string; slug?: string; categories?: { slug?: string } | { slug?: string }[] | null } | null;
  booking_items?: { start_at: string; end_at: string; venue_resources?: { name?: string; capacity?: number } | null }[];
}

/** A booked court holds everyone who fits. Arenas that charge per person only let in those paid for. */
export function placesPaidFor(pricingModel: string | undefined, capacity: number, paidPeople: number): number {
  const wholeCourt = ["HOURLY", "COURT_HOURLY", "PER_GAME"].includes(pricingModel ?? "");
  const most = wholeCourt ? capacity : pricingModel === "PER_PERSON" ? Math.min(paidPeople, capacity) : 1;
  return Math.min(MAX_PLAYERS, most);
}

/** The booking, ready to invite players to, or null when it isn't paid, has started or is for one person. */
export function toInviteBooking(b: BookingRow, now = Date.now()): InviteBooking | null {
  const slot = b.booking_items?.[0];
  // An arena booking becomes CONFIRMED only after it's paid (and accepted, where the arena asks for that).
  if (b.status !== "CONFIRMED" || !slot || !b.venue_id || new Date(slot.start_at).getTime() <= now) return null;
  const places = placesPaidFor(b.price_breakdown?.pricing_model, slot.venue_resources?.capacity ?? 1, b.participant_count ?? 1);
  if (places < 2) return null;
  const category = b.venues?.categories;
  return {
    id: b.id,
    venueId: b.venue_id,
    venueName: b.venues?.name ?? "Arena",
    venueSlug: b.venues?.slug,
    categorySlug: (Array.isArray(category) ? category[0]?.slug : category?.slug) ?? "",
    court: slot.venue_resources?.name ?? "Court",
    start_at: slot.start_at,
    end_at: slot.end_at,
    paid: Math.round(Number(b.total_amount)),
    places,
  };
}

/** Whole hours, 1 to 4, as games store it. */
export const hoursOf = (b: Pick<InviteBooking, "start_at" | "end_at">) =>
  Math.min(4, Math.max(1, Math.ceil((new Date(b.end_at).getTime() - new Date(b.start_at).getTime()) / 3_600_000)));

/** What to show on a booking: the invite already published for it, or the booking to invite with. */
export interface BookingInvite {
  booking: InviteBooking | null;
  game: Pick<Game, "id" | "players" | "spots"> | null;
}

export function inviteFor(b: BookingRow, games: Game[], now?: number): BookingInvite | null {
  const game = games.find((g) => g.booking_id === b.id && g.status === "OPEN") ?? null;
  const booking = game ? null : toInviteBooking(b, now);
  return game || booking ? { booking, game } : null;
}
