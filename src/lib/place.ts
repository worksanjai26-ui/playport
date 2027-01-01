"use client";

import { useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

/**
 * What was open on a page: a post, its comments, a chat, a tab. It is kept in that step of the
 * browser's history, so Back brings it back exactly, and opening the page afresh starts clean.
 */
export interface Place {
  /** The page it belongs to. While a new page is loading, history still holds the old one's. */
  path: string;
  tab?: string;
  /** The full-screen list of posts: which list, and the post it was opened at. */
  viewer?: { list: string; id: string };
  /** The post whose comments are open. */
  comments?: string;
  /** The profile photo is open big. */
  photo?: boolean;
  chat?: string;
  /** The chat is a step of its own on top of the list, so Back closes only the chat. */
  chatOverList?: boolean;
  /** Words typed in a search box. */
  q?: string;
  /** A list's own filter, such as Upcoming or Spent. */
  filter?: string;
  /** Explore's search and filters as in its address; empty when you cleared them. */
  explore?: string;
  view?: "list" | "map";
}

export function readPlace(path = window.location.pathname): Place | null {
  const place = (window.history.state as { place?: Place } | null)?.place;
  return place?.path === path ? place : null;
}

/** `push` adds a step that Back undoes; `replace` only notes it on the step you're on. */
export function setPlace(change: Omit<Partial<Place>, "path">, how: "push" | "replace", url?: string) {
  const place = { ...readPlace(), ...change, path: window.location.pathname };
  if (how === "push") window.history.pushState({ place }, "", url);
  else window.history.replaceState({ place }, "", url);
}

const never = () => () => {};

/** False while the server's page is being matched after a reload, then true. */
export const useReady = () => useSyncExternalStore(never, () => true, () => false);

/** Runs once as the screen first shows, with what was open when you left it. Set state in it. */
export function useRestorePlace(restore: (place: Place) => void) {
  const path = usePathname();
  const ready = useReady();
  const [done, setDone] = useState(false);
  if (!ready || done) return;
  setDone(true);
  const place = readPlace(path);
  if (place) restore(place);
}
