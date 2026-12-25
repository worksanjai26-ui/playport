"use client";

import { useId, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { STATE, areaPlace, suggestAreas, type Area } from "@/lib/location/tamil-nadu-areas";

export interface PickedArea extends Area {
  state: string;
}

const toPicked = (a: Area): PickedArea => ({ ...a, state: STATE });

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: { name?: string; city?: string; district?: string; state?: string; postcode?: string };
}

/** Wider search for places that aren't on our list, kept to Tamil Nadu. */
async function searchPlaces(q: string, signal: AbortSignal): Promise<PickedArea[]> {
  // Box around Tamil Nadu; Photon may still return border places in Kerala, Karnataka or Andhra, so filter by state.
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=en&limit=8&lat=11.1&lon=78.6&bbox=76.2,8.0,80.4,13.6`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = (await res.json()) as { features?: PhotonFeature[] };
  return (data.features ?? [])
    .filter((f) => f.properties.name && (!f.properties.state || f.properties.state === STATE))
    .map((f) => ({
      name: f.properties.name!,
      pin: /^\d{6}$/.test(f.properties.postcode ?? "") ? f.properties.postcode! : "",
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
      city: f.properties.city ?? f.properties.district ?? f.properties.name!,
      state: STATE,
    }));
}

/**
 * Type an area or a PIN code and pick from the list, like booking a cab:
 * "ve" shows "Velachery, Chennai, Tamil Nadu"; "coim" shows Coimbatore and its areas.
 * Picking fills the PIN code and map position.
 */
export function AreaPicker({
  value,
  onChange,
  invalid,
}: {
  value: PickedArea | null;
  onChange: (area: PickedArea | null) => void;
  invalid?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [more, setMore] = useState<PickedArea[]>([]);
  const [searching, setSearching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abort = useRef<AbortController | null>(null);

  const local = suggestAreas(text).map(toPicked);
  // One row per place name, ours first.
  const seen = new Set<string>();
  const options = [...local, ...more]
    .filter((a) => {
      // Same name in two cities (Anna Nagar in Chennai and Madurai) stays as two rows.
      const key = `${a.name}|${a.city}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 7);

  function type(next: string) {
    setText(next);
    setOpen(true);
    setActive(0);
    setMore([]);
    if (timer.current) clearTimeout(timer.current);
    abort.current?.abort();
    const q = next.trim();
    // Only look further when our own list has little to offer.
    if (q.length < 3 || /^\d+$/.test(q) || suggestAreas(q).length >= 3) {
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(() => {
      const ctrl = new AbortController();
      abort.current = ctrl;
      searchPlaces(q, ctrl.signal)
        .then((found) => setMore(found))
        .catch(() => setMore([]))
        .finally(() => setSearching(false));
    }, 300);
  }

  function pick(a: PickedArea) {
    onChange(a);
    setText("");
    setOpen(false);
  }

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-brand bg-brand-tint/50 p-3">
        <MapPin className="h-5 w-5 shrink-0 text-zinc-500" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-black">{value.name}</p>
          <p className="truncate text-xs text-zinc-600">
            {areaPlace(value)}
            {value.pin && ` · ${value.pin}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="h-11 shrink-0 px-2 text-sm font-semibold text-brand cursor-pointer"
        >
          Change
        </button>
      </div>
    );
  }

  const listId = `${id}-list`;
  const showList = open && text.trim().length > 0;
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      <Input
        id={id}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-invalid={invalid || undefined}
        aria-activedescendant={showList && options[active] ? `${id}-${active}` : undefined}
        aria-label="Area or PIN code"
        value={text}
        inputMode="text"
        autoComplete="off"
        placeholder="Type your area or PIN code"
        className="h-12 pl-10 text-base"
        onChange={(e) => type(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!showList || options.length === 0) return;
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
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-xl border border-black/10 bg-white py-1 shadow-lg"
        >
          {options.map((a, i) => (
            <li
              key={`${a.name}-${a.lat}`}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(a)}
              onMouseEnter={() => setActive(i)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2 ${i === active ? "bg-brand-tint" : ""}`}
            >
              <MapPin className="h-4 w-4 shrink-0 text-zinc-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-black">{a.name}</span>
                <span className="block truncate text-xs text-zinc-600">
                  {areaPlace(a)}
                </span>
              </span>
              {a.pin && <span className="shrink-0 text-xs font-semibold tabular-nums text-zinc-500">{a.pin}</span>}
            </li>
          ))}
          {options.length === 0 && (
            <li className="px-3.5 py-3 text-sm text-zinc-600">
              {searching ? "Looking for places…" : "No area found. Try the area's name or its 6-digit PIN code."}
            </li>
          )}
          {options.length > 0 && searching && <li className="px-3.5 py-2 text-xs text-zinc-500">Looking for more places…</li>}
        </ul>
      )}
    </div>
  );
}
