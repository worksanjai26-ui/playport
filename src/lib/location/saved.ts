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

const ask = (options: PositionOptions) =>
  new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));

/**
 * Asks the browser where you are, with errors that say what to do next. The quick, rough way first
 * (Wi-Fi and network, which is all a laptop has). If that finds nothing, GPS gets a longer try.
 */
export async function requestGpsLocation(): Promise<SavedLocation> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    throw new Error("Location isn't available in this browser. Pick your area instead.");
  }
  let pos: GeolocationPosition;
  try {
    try {
      pos = await ask({ enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60_000 });
    } catch (e) {
      if ((e as GeolocationPositionError).code === 1) throw e;
      pos = await ask({ enableHighAccuracy: true, timeout: 15_000, maximumAge: 10 * 60_000 });
    }
  } catch (e) {
    throw new Error(
      (e as GeolocationPositionError).code === 1
        ? "Location is blocked for PlayPort. Allow it from the icon beside the web address, then try again."
        : "This device couldn't find where you are. Turn on its location setting, or pick your area instead."
    );
  }
  return { lat: pos.coords.latitude, lng: pos.coords.longitude, label: "Your current location", source: "gps" };
}
