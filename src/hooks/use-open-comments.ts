"use client";

import { readPlace, setPlace, useRestorePlace } from "@/lib/place";
import { feedSpot, glideFeed, type FeedSpot } from "@/lib/feed-glide";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

const WIDE = "(min-width: 1024px)";
const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

/** On laptops comments sit beside the feed; on phones and tablets they fill the screen. */
export function useWideScreen() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(WIDE).matches, () => false);
}

const cardOf = (id: string) => document.querySelector<HTMLElement>(`[data-comments-post="${CSS.escape(id)}"]`);

/**
 * Which post's comments are open. Opening them beside the feed makes the feed narrower, so
 * this keeps the post you tapped at the same height on the screen, and glides the feed across.
 */
export function useOpenComments() {
  const [openId, setOpenId] = useState<string | null>(null);
  useRestorePlace((place) => {
    if (place.comments) setOpenId(place.comments);
  });
  const anchor = useRef<{ id: string; top: number; spot: FeedSpot | null } | null>(null);

  function change(next: string | null) {
    const id = next ?? openId;
    const card = id ? cardOf(id) : null;
    anchor.current = id && card ? { id, top: card.getBoundingClientRect().top, spot: feedSpot(card, !next) } : null;
    setOpenId(next);
    // On phones the comments are a step of their own (see PostComments).
    if (window.matchMedia(WIDE).matches && (next || readPlace()?.comments)) setPlace({ comments: next ?? undefined }, "replace");
  }

  useLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    const card = a ? cardOf(a.id) : null;
    if (!a || !card) return a?.spot?.ghost?.remove();
    const moved = card.getBoundingClientRect().top - a.top;
    if (Math.abs(moved) > 1) (card.closest("[data-post-scroller]") ?? window).scrollBy({ top: moved, behavior: "instant" });
    if (a.spot) glideFeed(card, a.spot);
  }, [openId]);

  return { openId, toggle: (id: string) => change(openId === id ? null : id), close: () => change(null) };
}
