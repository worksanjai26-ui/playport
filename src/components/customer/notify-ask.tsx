"use client";

import { useState, useSyncExternalStore } from "react";
import { Bell, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";

type Perm = NotificationPermission | "unsupported";

const readPerm = (): Perm => ("Notification" in window ? Notification.permission : "unsupported");

/**
 * Asks for notifications at the moment they're useful: right after a booking,
 * about that booking. Never on page load. Hides itself once answered.
 */
export function NotifyAsk() {
  const initial = useSyncExternalStore(() => () => {}, readPerm, () => "unsupported" as Perm);
  const [perm, setPerm] = useState<Perm | null>(null);
  const [asking, setAsking] = useState(false);
  const state = perm ?? initial;

  if (state === "unsupported" || (state === "granted" && perm === null)) return null;

  if (state === "granted") {
    return (
      <p className="flex items-center justify-center gap-2 rounded-xl bg-brand-tint px-3 py-2.5 text-sm font-semibold text-black" role="status">
        <BellRing className="h-4 w-4 text-zinc-500" /> Booking updates are on for this phone
      </p>
    );
  }
  if (state === "denied") {
    return (
      <p className="rounded-xl bg-zinc-100 px-3 py-2.5 text-xs text-zinc-700">
        Notifications are blocked for PlayPort. To get booking updates, allow them in your browser&apos;s site settings.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-black/10 bg-white p-4 text-left">
      <p className="flex items-center gap-2 text-sm font-bold text-black">
        <Bell className="h-4 w-4 text-zinc-500" /> Get updates about this booking?
      </p>
      <p className="mt-1 text-xs text-zinc-600">We&apos;ll tell you if the arena changes or cancels your slot.</p>
      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          variant="accent"
          className="flex-1"
          loading={asking}
          onClick={async () => {
            setAsking(true);
            try {
              setPerm(await Notification.requestPermission());
            } finally {
              setAsking(false);
            }
          }}
        >
          Turn on updates
        </Button>
        <Button type="button" variant="ghost" onClick={() => setPerm("denied")} className="px-3">
          Not now
        </Button>
      </div>
    </div>
  );
}
