"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import { removeCourt, saveCourt } from "@/app/owner/actions";
import type { OwnerCourt, OwnerVenueDetails } from "@/services/owner.service";
import { ResultNote, VenueChips, clock12, fieldInput, fieldLabel, hhmm, useAction } from "@/components/owner/owner-ui";

export const MODELS = [
  { value: "HOURLY", label: "By the hour", unit: "an hour" },
  { value: "COURT_HOURLY", label: "Per court, by the hour", unit: "a court an hour" },
  { value: "PER_PERSON", label: "Per person", unit: "a person" },
  { value: "PER_SESSION", label: "Per session", unit: "a session" },
  { value: "PER_GAME", label: "Per game", unit: "a game" },
  { value: "DAILY_PASS", label: "Day pass", unit: "a day" },
  { value: "WEEKLY_PASS", label: "Week pass", unit: "a week" },
  { value: "MONTHLY_MEMBERSHIP", label: "Monthly membership", unit: "a month" },
] as const;

const unitOf = (model: string) => MODELS.find((m) => m.value === model)?.unit ?? "a slot";

function CourtForm({ venueId, court, onClose }: { venueId: string; court: OwnerCourt | null; onClose: () => void }) {
  const rule = court?.rule;
  const [name, setName] = useState(court?.name ?? "");
  const [model, setModel] = useState(rule?.pricing_model ?? "HOURLY");
  const [base, setBase] = useState(rule ? String(rule.base_price) : "");
  const [busy, setBusy] = useState(rule?.peak_hour_price != null);
  const [peak, setPeak] = useState(rule?.peak_hour_price != null ? String(rule.peak_hour_price) : "");
  const [from, setFrom] = useState(hhmm(rule?.peak_start_time, "18:00"));
  const [to, setTo] = useState(hhmm(rule?.peak_end_time, "22:00"));
  const [weekend, setWeekend] = useState(rule?.weekend_price != null ? String(rule.weekend_price) : "");
  const { pending, result, run } = useAction();
  const num = (s: string) => (s.trim() === "" ? null : Number(s));

  return (
    <form
      className="space-y-4 rounded-2xl border border-brand/40 bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            saveCourt({
              venueId,
              courtId: court?.id ?? null,
              ruleId: rule?.id ?? null,
              name,
              model: model as (typeof MODELS)[number]["value"],
              basePrice: Number(base),
              peakPrice: busy ? num(peak) : null,
              weekendPrice: num(weekend),
              peakStart: busy ? from : null,
              peakEnd: busy ? to : null,
            }),
          (r) => r.ok && onClose()
        );
      }}
    >
      <div>
        <label htmlFor="c-name" className={fieldLabel}>Court name</label>
        <input id="c-name" className={fieldInput} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Court 1, 7-a-side turf" />
      </div>
      <div>
        <p id="c-model" className={fieldLabel}>How players pay</p>
        <Select labelledBy="c-model" value={model} onChange={setModel} options={MODELS.map((m) => ({ value: m.value, label: m.label }))} />
      </div>
      <div>
        <label htmlFor="c-base" className={fieldLabel}>Price ({unitOf(model)})</label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-zinc-500">₹</span>
          <input id="c-base" className={`${fieldInput} pl-8`} inputMode="numeric" value={base} onChange={(e) => setBase(e.target.value.replace(/\D/g, ""))} placeholder="1200" />
        </div>
      </div>

      <label className="-mt-3 mb-1 flex min-h-11 cursor-pointer items-center gap-3">
        <input type="checkbox" checked={busy} onChange={(e) => setBusy(e.target.checked)} className="h-5 w-5 accent-[#FF5500]" />
        <span className="text-sm font-semibold text-black">Charge more in busy hours</span>
      </label>
      {busy && (
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label htmlFor="c-peak" className={fieldLabel}>Busy-hour price</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-zinc-500">₹</span>
              <input id="c-peak" className={`${fieldInput} pl-8`} inputMode="numeric" value={peak} onChange={(e) => setPeak(e.target.value.replace(/\D/g, ""))} placeholder="1600" />
            </div>
          </div>
          <div>
            <label htmlFor="c-from" className={fieldLabel}>From</label>
            <input id="c-from" type="time" className={fieldInput} value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label htmlFor="c-to" className={fieldLabel}>To</label>
            <input id="c-to" type="time" className={fieldInput} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      )}
      <div>
        <label htmlFor="c-weekend" className={fieldLabel}>Weekend price <span className="font-normal text-zinc-500">(leave empty for the same price)</span></label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base text-zinc-500">₹</span>
          <input id="c-weekend" className={`${fieldInput} pl-8`} inputMode="numeric" value={weekend} onChange={(e) => setWeekend(e.target.value.replace(/\D/g, ""))} placeholder="Same as above" />
        </div>
      </div>

      <ResultNote result={result} />
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="h-12 flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="accent" className="h-12 flex-1" loading={pending}>
          {pending ? "Saving…" : "Save court"}
        </Button>
      </div>
    </form>
  );
}

function CourtCard({ venueId, court, onEdit }: { venueId: string; court: OwnerCourt; onEdit: () => void }) {
  const { pending, result, run } = useAction();
  const r = court.rule;
  return (
    <li className="rounded-2xl border border-black/10 bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-base font-bold text-black">{court.name}</p>
          {r ? (
            <p className="text-sm text-zinc-700">
              <span className="font-bold text-black">{formatINR(r.base_price)}</span> {unitOf(r.pricing_model)}
            </p>
          ) : (
            <p className="text-sm font-semibold text-rose-700">No price yet. Players can&apos;t book it.</p>
          )}
          {r?.peak_hour_price != null && (
            <p className="text-xs text-zinc-600">
              {formatINR(r.peak_hour_price)} from {clock12(r.peak_start_time)} to {clock12(r.peak_end_time)}
            </p>
          )}
          {r?.weekend_price != null && <p className="text-xs text-zinc-600">{formatINR(r.weekend_price)} on weekends</p>}
        </div>
        <div className="-mt-2.5 -mr-3 flex shrink-0">
        <button type="button" onClick={onEdit} aria-label={`Edit ${court.name}`} className="flex h-11 w-11 items-center justify-center rounded-full text-brand hover:bg-brand-tint cursor-pointer">
          <Pencil className="h-5 w-5" />
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm(`Remove ${court.name}? Players won't be able to book it.`)) run(() => removeCourt(venueId, court.id));
          }}
          aria-label={`Remove ${court.name}`}
          className="flex h-11 w-11 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="h-5 w-5" />
        </button>
        </div>
      </div>
      {result && !result.ok && <div className="mt-2"><ResultNote result={result} /></div>}
    </li>
  );
}

export function CourtsEditor({ details }: { details: OwnerVenueDetails[] }) {
  const [venueId, setVenueId] = useState(details[0]?.venue.id ?? "");
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const current = details.find((d) => d.venue.id === venueId) ?? details[0];
  if (!current) return null;

  return (
    <div className="space-y-3">
      <VenueChips venues={details.map((d) => d.venue)} value={current.venue.id} onChange={(id) => { setVenueId(id); setEditing(null); }} />
      <p className="text-sm text-zinc-600">
        Add each court, turf or lane players can book, and what it costs. Arena cards show your lowest price.
      </p>
      <ul className="space-y-3">
        {current.courts.map((c) =>
          editing === c.id ? (
            <li key={c.id}>
              <CourtForm venueId={current.venue.id} court={c} onClose={() => setEditing(null)} />
            </li>
          ) : (
            <CourtCard key={c.id} venueId={current.venue.id} court={c} onEdit={() => setEditing(c.id)} />
          )
        )}
      </ul>
      {current.courts.length === 0 && editing !== "new" && (
        <p className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-zinc-600">
          No courts yet. Add one so players can book {current.venue.name}.
        </p>
      )}
      {editing === "new" ? (
        <CourtForm venueId={current.venue.id} court={null} onClose={() => setEditing(null)} />
      ) : (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-dashed border-brand/50 text-base font-semibold text-brand hover:bg-brand-tint cursor-pointer"
        >
          <Plus className="h-5 w-5" /> Add a court
        </button>
      )}
    </div>
  );
}
