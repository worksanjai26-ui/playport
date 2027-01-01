/**
 * An offer code the player tapped "Claim" on. Kept for this browser session so
 * the next checkout lists it first, ready to apply, wherever they end up booking.
 */
const KEY = "pp-claimed-code";

export function saveClaimedCode(code: string) {
  try {
    sessionStorage.setItem(KEY, code.toUpperCase());
  } catch {
    // Private mode: the player can still type the code.
  }
}

export function readClaimedCode(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function clearClaimedCode() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}
