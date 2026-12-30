"use client";

import { useEffect, useState } from "react";

export interface Presence {
  is_online: boolean;
  last_seen_at: string | null;
}

/**
 * Tells PlayPort you're here once a minute while it's on screen. With `chat`, also keeps
 * that player's "Active now" or last seen up to date.
 */
export function usePresence(chat?: string): Presence | null {
  const [presence, setPresence] = useState<Presence | null>(null);
  useEffect(() => {
    let live = true;
    async function ping() {
      if (document.visibilityState !== "visible") return;
      const res = await fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat }),
      }).catch(() => null);
      const data = res?.ok ? await res.json().catch(() => null) : null;
      if (live && data?.presence) setPresence(data.presence);
    }
    void ping();
    const timer = window.setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      live = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [chat]);
  return presence;
}
