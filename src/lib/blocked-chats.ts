"use client";

import { useSyncExternalStore } from "react";
import { noteBlock } from "@/lib/my-changes";

/** Players (or chats) the visitor blocked, kept on this device. Players are also saved on the server. */
const KEY = "pp-blocked";
const EVENT = "pp-blocked-change";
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

export function useBlockedKeys(): string[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function setBlocked(key: string, on: boolean) {
  const keys = read().filter((k) => k !== key);
  write(on ? [key, ...keys] : keys);
  noteBlock(key, on);
  // So their posts and comments are hidden too. An arena's chat isn't a person: the server ignores it.
  void fetch("/api/community", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "BLOCK", username: key, active: on }),
  }).catch(() => {});
}
