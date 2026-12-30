"use client";

import { useSyncExternalStore } from "react";

/** A small value kept on this device, the same in every open tab. `parse` turns what was saved into a safe value. */
export function deviceStore<T>(key: string, empty: T, parse: (saved: unknown) => T) {
  const event = `${key}-change`;
  let cache: T | null = null;

  function read(): T {
    if (cache !== null) return cache;
    try {
      cache = parse(JSON.parse(localStorage.getItem(key) ?? "null"));
    } catch {
      cache = empty;
    }
    return cache;
  }
  function write(next: T) {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* private mode: still works for this visit */
    }
    window.dispatchEvent(new Event(event));
  }
  function subscribe(cb: () => void) {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return;
      cache = null;
      cb();
    };
    window.addEventListener(event, cb);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(event, cb);
      window.removeEventListener("storage", onStorage);
    };
  }
  return { read, write, use: () => useSyncExternalStore(subscribe, read, () => empty) };
}
