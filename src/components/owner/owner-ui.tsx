"use client";

import { useState, useTransition } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import type { ActionResult } from "@/app/owner/actions";

/** Venue chips at the top of a page when the owner has more than one venue. */
export function VenueChips({
  venues,
  value,
  onChange,
}: {
  venues: Array<{ id: string; name: string }>;
  value: string;
  onChange: (id: string) => void;
}) {
  if (venues.length < 2) return null;
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto no-scrollbar px-4 sm:-mx-6 sm:px-6" role="tablist" aria-label="Pick a venue">
      {venues.map((v) => (
        <button
          key={v.id}
          type="button"
          role="tab"
          aria-selected={v.id === value}
          onClick={() => onChange(v.id)}
          className={`h-11 max-w-[80vw] shrink-0 truncate rounded-xl px-4 text-sm font-semibold cursor-pointer ${
            v.id === value ? "bg-brand text-white" : "border border-black/10 bg-white text-black"
          }`}
        >
          {v.name}
        </button>
      ))}
    </div>
  );
}

/** Runs a server action and keeps its result message for the screen. */
export function useAction() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  function run(action: () => Promise<ActionResult>, after?: (r: ActionResult) => void) {
    setResult(null);
    start(async () => {
      try {
        const r = await action();
        setResult(r);
        after?.(r);
      } catch {
        setResult({ ok: false, error: "You seem to be offline. Check your connection and try again." });
      }
    });
  }
  return { pending, result, run, clear: () => setResult(null) };
}

export function ResultNote({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  if (result.ok) {
    return result.message ? (
      <p role="status" className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <span>{result.message}</span>
      </p>
    ) : null;
  }
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{result.error}</span>
    </p>
  );
}

export const fieldLabel = "mb-1.5 block text-sm font-semibold text-black";
export const fieldInput =
  "h-12 w-full rounded-xl border border-black/10 bg-white px-3.5 text-base text-black placeholder:text-zinc-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";

/** "18:00:00" → "18:00" for time inputs. */
export const hhmm = (t: string | null | undefined, fallback = "") => (t ? t.slice(0, 5) : fallback);

/** "18:00:00" → "6 PM", "06:30" → "6:30 AM" */
export function clock12(t: string | null | undefined) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const hour = h % 12 || 12;
  const suffix = h >= 12 ? "PM" : "AM";
  return m ? `${hour}:${String(m).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
}
