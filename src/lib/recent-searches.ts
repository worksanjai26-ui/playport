"use client";

import { useSyncExternalStore } from "react";

/** A player's last few searches, kept on this device. One list per search box. */
const MAX = 6;
const EMPTY: string[] = [];

function createRecentStore(key: string) {
  const event = `${key}-change`;
  let cacheRaw: string | null = null;
  let cacheList: string[] = EMPTY;

  function read(): string[] {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      return EMPTY;
    }
    if (raw === cacheRaw) return cacheList;
    cacheRaw = raw;
    try {
      const parsed = JSON.parse(raw ?? "[]");
      cacheList = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : EMPTY;
    } catch {
      cacheList = EMPTY;
    }
    return cacheList;
  }

  function write(list: string[]) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Storage blocked: nothing to remember.
    }
    window.dispatchEvent(new Event(event));
  }

  function subscribe(cb: () => void) {
    window.addEventListener(event, cb);
    window.addEventListener("storage", cb);
    return () => {
      window.removeEventListener(event, cb);
      window.removeEventListener("storage", cb);
    };
  }

  return {
    use: () => useSyncExternalStore(subscribe, read, () => EMPTY),
    add(term: string) {
      const t = term.trim();
      if (!t) return;
      write([t, ...read().filter((p) => p.toLowerCase() !== t.toLowerCase())].slice(0, MAX));
    },
    remove(term: string) {
      write(read().filter((p) => p !== term));
    },
    clear() {
      write([]);
    },
  };
}

const arenas = createRecentStore("pp-recent-searches");
export const useRecentSearches = arenas.use;
export const addRecentSearch = arenas.add;
export const removeRecentSearch = arenas.remove;
export const clearRecentSearches = arenas.clear;

/** Community has its own list, so people searches don't mix with arena searches. */
export const communityRecent = createRecentStore("pp-recent-community");

/** Recent Messages searches (kept apart from arena and Community searches). */
export const messagesRecent = createRecentStore("pp-recent-messages");
