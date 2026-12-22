/**
 * The booking a player was in the middle of, per arena: court, plan, date,
 * time, players, offer and payment method. Kept on the device for 2 days so
 * leaving the page (or the app) and coming back picks up where they left off.
 */
export type PayMethod = "upi" | "card" | "netbanking";

export type BookingDraft = {
  resourceId: string;
  ruleId: string;
  date: string;
  startHour: number;
  players: number;
  coupon: string | null;
  method: PayMethod;
  savedAt: number;
};

const KEY = "pp-booking-draft";
const MAX_AGE_MS = 2 * 24 * 60 * 60 * 1000;

function readAll(): Record<string, BookingDraft> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, BookingDraft>;
  } catch {
    return {};
  }
}

export function readBookingDraft(venueId: string, now = Date.now()): BookingDraft | null {
  if (typeof window === "undefined") return null;
  const d = readAll()[venueId];
  return d && now - d.savedAt < MAX_AGE_MS ? d : null;
}

export function saveBookingDraft(venueId: string, draft: Omit<BookingDraft, "savedAt">) {
  try {
    const all = readAll();
    all[venueId] = { ...draft, savedAt: Date.now() };
    // Keep the 10 most recent arenas.
    const kept = Object.entries(all)
      .sort((a, b) => b[1].savedAt - a[1].savedAt)
      .slice(0, 10);
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(kept)));
  } catch {
    // Storage blocked: the booking still works, it just won't be remembered.
  }
}

/** After a booking goes through, forget the offer so it isn't re-used by mistake. */
export function clearDraftCoupon(venueId: string) {
  const d = readBookingDraft(venueId);
  if (d) saveBookingDraft(venueId, { ...d, coupon: null });
}
