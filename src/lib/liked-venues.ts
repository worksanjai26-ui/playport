"use client";

import { useSyncExternalStore } from "react";

/** Arenas the visitor liked (the heart on an arena's page), kept on this device. */
const KEY = "pp-liked-venues";
const EVENT = "pp-liked-venues-change";
const EMPTY: string[] = [];

let cache: string[] | null = null;

function read(): string[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    cache = Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
  } catch {
    cache = [];
  }
  return cache;
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLikedVenueIds(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleLikedVenue(id: string) {
  const ids = read();
  cache = ids.includes(id) ? ids.filter((v) => v !== id) : [id, ...ids];
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* private mode: still works for this visit */
  }
  window.dispatchEvent(new Event(EVENT));
}
