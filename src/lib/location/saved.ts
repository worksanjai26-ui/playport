/** The player's chosen location (GPS or a picked area), remembered across visits. */
export interface SavedLocation {
  lat: number;
  lng: number;
  label: string;
  source: "gps" | "area";
}

const KEY = "pp-location";
const ASKED_KEY = "pp-location-asked";
const EVENT = "pp-location-change";

export function readSavedLocationRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function parseSavedLocation(raw: string | null): SavedLocation | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as SavedLocation;
    return typeof v.lat === "number" && typeof v.lng === "number" ? v : null;
  } catch {
    return null;
  }
}

export function saveLocation(loc: SavedLocation) {
  try {
    localStorage.setItem(KEY, JSON.stringify(loc));
    localStorage.setItem(ASKED_KEY, "1");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function hasBeenAsked(): boolean {
  try {
    return localStorage.getItem(ASKED_KEY) === "1";
  } catch {
    return true;
  }
}

export function markAsked() {
  try {
    localStorage.setItem(ASKED_KEY, "1");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeSavedLocation(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Promise wrapper for the browser prompt, with errors that say what to do next. */
export function requestGpsLocation(): Promise<SavedLocation> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location isn't available in this browser. Pick your area below."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: "Your current location",
          source: "gps",
        }),
      (err) =>
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? "Location is blocked for this site. Allow it from the lock icon in the address bar, or pick your area below."
              : "We couldn't get a fix on your location. Check that location is on, or pick your area below."
          )
        ),
      { timeout: 8000, maximumAge: 5 * 60_000 }
    );
  });
}
