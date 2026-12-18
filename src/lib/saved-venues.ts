"use client";

import { useSyncExternalStore } from "react";

/** Arenas the visitor bookmarked, kept on this device (newest first). */
const KEY = "pp-saved-venues";
const EVENT = "pp-saved-venues-change";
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

function write(ids: string[]) {
  cache = ids;
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* private mode: still works for this visit */
  }
  window.dispatchEvent(new Event(EVENT));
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

export function useSavedVenueIds(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleSavedVenue(id: string) {
  const ids = read();
  write(ids.includes(id) ? ids.filter((v) => v !== id) : [id, ...ids]);
}

export function removeSavedVenue(id: string) {
  write(read().filter((v) => v !== id));
}

/** Put an arena back where it was (used by Undo). */
export function restoreSavedVenue(id: string, index: number) {
  const ids = read().filter((v) => v !== id);
  ids.splice(Math.min(index, ids.length), 0, id);
  write(ids);
}
