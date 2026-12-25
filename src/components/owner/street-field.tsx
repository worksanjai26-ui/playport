"use client";

import { useId, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { Input } from "@/components/ui/input";
import { STATE } from "@/lib/location/tamil-nadu-areas";

interface Street {
  name: string;
  near: string;
}

interface PhotonFeature {
  properties: { name?: string; street?: string; locality?: string; district?: string; city?: string; state?: string };
}

/** Streets and landmarks near the picked area, from Photon (OpenStreetMap). */
async function searchStreets(q: string, near: { lat: number; lng: number; name: string }, signal: AbortSignal): Promise<Street[]> {
  const d = 0.06; // about 6 km around the area
  const bbox = [near.lng - d, near.lat - d, near.lng + d, near.lat + d].join(",");
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=en&limit=8&lat=${near.lat}&lon=${near.lng}&bbox=${bbox}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as { features?: PhotonFeature[] };
  const seen = new Set<string>();
  return (data.features ?? [])
    .filter((f) => (f.properties.name || f.properties.street) && (!f.properties.state || f.properties.state === STATE))
    .map((f) => ({
      name: f.properties.name ?? f.properties.street!,
      near: f.properties.locality ?? f.properties.district ?? f.properties.city ?? near.name,
    }))
    .filter((s) => {
      const k = s.name.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 5);
}

/**
 * Street address with suggestions: type "100 feet" and pick "100 Feet Road".
 * Suggestions are streets and landmarks near the area already picked; the owner adds the door number.
 */
export function StreetField({
  id,
  value,
  onChange,
  onBlur,
  near,
  describedBy,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  near: { lat: number; lng: number; name: string } | null;
  describedBy?: string;
  invalid?: boolean;
}) {
  const listId = `${useId()}-streets`;
  const [options, setOptions] = useState<Street[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abort = useRef<AbortController | null>(null);

  function type(next: string) {
    onChange(next);
    setActive(0);
    if (timer.current) clearTimeout(timer.current);
    abort.current?.abort();
    // Search on the street part, without a door number at the start.
    const q = next.replace(/^[\d/\-\s,]+/, "").trim();
    if (!near || q.length < 3) {
      setOptions([]);
      return;
    }
    timer.current = setTimeout(() => {
      const ctrl = new AbortController();
      abort.current = ctrl;
      searchStreets(q, near, ctrl.signal)
        .then((found) => {
          setOptions(found);
          setOpen(true);
        })
        .catch(() => setOptions([]));
    }, 300);
  }

  function pick(s: Street) {
    // Keep a door number they already typed: "12, " + "100 Feet Road".
    const door = value.match(/^[\d/\-\s]+[,\s]*/)?.[0] ?? "";
    onChange(`${door}${s.name}`);
    setOptions([]);
    setOpen(false);
  }

  const showList = open && options.length > 0;
  return (
    <>
      <Input
        id={id}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => type(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setTimeout(() => setOpen(false), 150);
          onBlur?.();
        }}
        onKeyDown={(e) => {
          if (!showList) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => (i + 1) % options.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => (i - 1 + options.length) % options.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            pick(options[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        autoComplete="address-line1"
        placeholder="e.g. 12, 100 Feet Road"
      />
      {showList && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border border-black/10 bg-white py-1 shadow-lg">
          {options.map((s, i) => (
            <li
              key={s.name}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(s)}
              onMouseEnter={() => setActive(i)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2 ${i === active ? "bg-brand-tint" : ""}`}
            >
              <MapPin className="h-4 w-4 shrink-0 text-zinc-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-black">{s.name}</span>
                <span className="block truncate text-xs text-zinc-600">Near {s.near}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
