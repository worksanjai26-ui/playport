"use client";

import { useState } from "react";
import { requestGpsLocation, saveLocation } from "@/lib/location/saved";
import { useSavedLocation } from "@/hooks/use-saved-location";

/** Live GPS when asked, falling back to the location the player saved earlier. */
export function useGeolocation() {
  const saved = useSavedLocation();
  const [live, setLive] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function requestLocation() {
    setLoading(true);
    setError(null);
    requestGpsLocation()
      .then((loc) => {
        setLive({ lat: loc.lat, lng: loc.lng });
        saveLocation(loc);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }

  const coords = live ?? (saved ? { lat: saved.lat, lng: saved.lng } : null);
  return { coords, label: saved?.label ?? null, error, loading, requestLocation };
}
