"use client";

import { deviceStore } from "@/lib/device-store";

/** Offers and news you liked or saved on Home, kept on this device. */
const store = (key: string) => {
  const kept = deviceStore<Record<string, boolean>>(key, {}, (saved) =>
    saved && typeof saved === "object" && !Array.isArray(saved) ? (saved as Record<string, boolean>) : {}
  );
  return {
    use: kept.use,
    toggle(id: string) {
      const next = { ...kept.read() };
      if (next[id]) delete next[id];
      else next[id] = true;
      kept.write(next);
    },
  };
};

export const likedNews = store("pp-liked-news");
export const savedNews = store("pp-saved-news");
