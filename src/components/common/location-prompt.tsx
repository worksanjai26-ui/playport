"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { LocateFixed, MapPin, X } from "lucide-react";
import { LOCATION_PRESETS } from "@/lib/location/chennai";
import {
  hasBeenAsked,
  markAsked,
  requestGpsLocation,
  saveLocation,
  subscribeSavedLocation,
} from "@/lib/location/saved";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";

const AREAS = LOCATION_PRESETS.filter((p) => p.city === "Chennai" && p.name !== "Chennai");
const CITIES = LOCATION_PRESETS.filter((p) => p.city !== "Chennai" && p.city !== "All");

/** First-visit sheet that asks where the player is, in PlayPort's own style (before the browser prompt). */
export function LocationPrompt() {
  const pathname = usePathname();
  const asked = useSyncExternalStore(subscribeSavedLocation, hasBeenAsked, () => true);
  // Let the homepage launch intro finish before asking.
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const open = ready && !asked && !pathname.startsWith("/venues/");
  useHideBottomNav(open);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 3200);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!open) return;
    dialogRef.current?.querySelector<HTMLButtonElement>("button[data-primary]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") markAsked();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  async function useGps() {
    setBusy(true);
    setError(null);
    try {
      saveLocation(await requestGpsLocation());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function pick(p: (typeof LOCATION_PRESETS)[number]) {
    saveLocation({ lat: p.latitude, lng: p.longitude, label: p.name, source: "area" });
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[3px] animate-fade-in" onClick={markAsked} aria-hidden />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="loc-title"
        aria-describedby="loc-desc"
        className="relative w-full max-w-md rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-layered-lg animate-sheet-up sm:rounded-3xl sm:pb-5"
      >
        <button
          type="button"
          onClick={markAsked}
          aria-label="Close and decide later"
          className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Stage the focus: the pin lands first, then the question, then the choices. */}
        <div className="flex justify-center pt-2 pb-1" aria-hidden>
          <span className="relative flex h-16 w-16 items-center justify-center">
            <span className="animate-pin-ripple absolute inset-2 rounded-full bg-brand/30" />
            <span className="animate-pin-drop relative flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-layered-lg">
              <MapPin className="h-7 w-7" strokeWidth={2.25} />
            </span>
          </span>
        </div>
        <h2 id="loc-title" className="stage-in mt-2 text-center text-xl font-bold text-black" style={{ animationDelay: "380ms" }}>
          Where do you play?
        </h2>
        <p id="loc-desc" className="stage-in mx-auto mt-1 text-center text-sm text-zinc-600 prose-width" style={{ animationDelay: "440ms" }}>
          We use this only to sort arenas by distance and show how far each one is. You can change it any
          time from Explore.
        </p>

        <button
          type="button"
          data-primary
          onClick={useGps}
          disabled={busy}
          style={{ animationDelay: "520ms" }}
          className="stage-in tactile mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-black text-sm font-semibold text-white disabled:opacity-70 cursor-pointer"
        >
          {busy ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
          ) : (
            <LocateFixed className="h-4 w-4" />
          )}
          {busy ? "Finding you…" : "Use my current location"}
        </button>
        <p className="mt-1.5 text-center text-xs text-zinc-600">Your browser will ask for permission next.</p>

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <div className="stage-in" style={{ animationDelay: "600ms" }}>
        <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-zinc-600">Or pick your area</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {AREAS.map((a) => (
            <button
              key={a.name}
              type="button"
              onClick={() => pick(a)}
              className="min-h-10 rounded-full border border-black/10 px-3.5 text-[13px] font-semibold text-zinc-800 hover:border-black cursor-pointer"
            >
              {a.name.replace(", Chennai", "")}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {CITIES.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => pick(c)}
              className="min-h-10 rounded-full bg-zinc-100 px-3.5 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer"
            >
              {c.name}
            </button>
          ))}
        </div>

        </div>

        <button
          type="button"
          onClick={markAsked}
          className="mt-4 h-11 w-full rounded-xl text-sm font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
