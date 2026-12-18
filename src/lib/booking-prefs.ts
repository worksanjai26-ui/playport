/**
 * Smart defaults: remember what the player picked last time, so the next
 * booking starts pre-filled (same court, time and group size).
 */
export interface BookingPrefs {
  byVenue: Record<string, { resourceId: string; ruleId: string; startHour: number; players: number }>;
  lastStartHour?: number;
  lastPlayers?: number;
}

const KEY = "pp-booking-prefs";

/** Raw stored string, or "" when nothing saved (stable value for useSyncExternalStore). */
export function readPrefsRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function readBookingPrefs(): BookingPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as BookingPrefs) : null;
  } catch {
    return null;
  }
}

export function saveBookingPrefs(venueId: string, pick: { resourceId: string; ruleId: string; startHour: number; players: number }) {
  try {
    const prev = readBookingPrefs() ?? { byVenue: {} };
    const next: BookingPrefs = {
      byVenue: { ...prev.byVenue, [venueId]: pick },
      lastStartHour: pick.startHour,
      lastPlayers: pick.players,
    };
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: no smart defaults, booking still works
  }
}
