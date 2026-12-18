"use client";

import { useSyncExternalStore } from "react";
import {
  parseSavedLocation,
  readSavedLocationRaw,
  subscribeSavedLocation,
  type SavedLocation,
} from "@/lib/location/saved";

/** Reads the remembered location; null on the server and until the player picks one. */
export function useSavedLocation(): SavedLocation | null {
  const raw = useSyncExternalStore(subscribeSavedLocation, readSavedLocationRaw, () => null);
  return parseSavedLocation(raw);
}
