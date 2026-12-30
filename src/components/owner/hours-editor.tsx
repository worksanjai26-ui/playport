"use client";

import { useState } from "react";
import { CalendarOff, Copy, Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { addBlock, removeBlock, saveHours } from "@/app/owner/actions";
import type { DayHours, OwnerBlock, OwnerVenueDetails } from "@/services/owner.service";
import { ResultNote, VenueChips, fieldInput, fieldLabel, hhmm, useAction } from "@/components/owner/owner-ui";

// Monday first, the way people read a week.
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Day = { day: number; closed: boolean; open: string; close: string; hasBreak: boolean; breakStart: string; breakEnd: string };

function toDays(hours: DayHours[]): Day[] {
  return ORDER.map((day) => {
    const h = hours.find((x) => x.day_of_week === day);
    return {
      day,
      closed: h?.is_closed ?? false,
      open: hhmm(h?.open_time, "06:00"),
      close: hhmm(h?.close_time, "23:00"),
      hasBreak: Boolean(h?.break_start_time),
      breakStart: hhmm(h?.break_start_time, "13:00"),
      breakEnd: hhmm(h?.break_end_time, "14:00"),
    };
  });
}

const timeInput = `${fieldInput} mt-1 h-11! px-3!`;

function WeekEditor({ details }: { details: OwnerVenueDetails }) {
  const [days, setDays] = useState(() => toDays(details.hours));
  const { pending, result, run } = useAction();
  const set = (i: number, patch: Partial<Day>) => setDays((all) => all.map((d, j) => (j === i ? { ...d, ...patch } : d)));

  return (
    <section className="rounded-2xl border border-black/10 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-black">Opening hours</p>
        <button
          type="button"
          onClick={() => setDays((all) => all.map((d) => ({ ...all[0], day: d.day })))}
          className="-my-3 flex h-11 items-center gap-1.5 text-sm whitespace-nowrap font-semibold text-brand cursor-pointer"
        >
          <Copy className="h-4 w-4 shrink-0 max-[359px]:hidden" /> Copy Monday to all
        </button>
      </div>
      {details.hours.length === 0 && (
        <p className="mt-1 text-xs text-zinc-600">Not set yet. We&apos;ve filled in 6 AM to 11 PM every day; change it and save.</p>
      )}
      <ul className="mt-1 divide-y divide-black/5">
        {days.map((d, i) => (
          <li key={d.day} className="py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-black">{NAMES[d.day]}</span>
              <span className="flex items-center gap-2 text-xs text-zinc-600">
                {d.closed ? "Closed" : "Open"}
                <Switch checked={!d.closed} onChange={(open) => set(i, { closed: !open })} label={`${NAMES[d.day]} open`} />
              </span>
            </div>
            {!d.closed && (
              <div className="mt-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs text-zinc-600">
                    Opens
                    <input type="time" className={timeInput} value={d.open} onChange={(e) => set(i, { open: e.target.value })} />
                  </label>
                  <label className="text-xs text-zinc-600">
                    Closes
                    <input type="time" className={timeInput} value={d.close} onChange={(e) => set(i, { close: e.target.value })} />
                  </label>
                </div>
                <label className={`flex min-h-11 cursor-pointer items-center gap-2 text-sm text-black ${d.hasBreak ? "" : "-mb-3"}`}>
                  <input type="checkbox" checked={d.hasBreak} onChange={(e) => set(i, { hasBreak: e.target.checked })} className="h-5 w-5 accent-[#FF5500]" />
                  Closed for a break
                </label>
                {d.hasBreak && (
                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs text-zinc-600">
                      Break from
                      <input type="time" className={timeInput} value={d.breakStart} onChange={(e) => set(i, { breakStart: e.target.value })} />
                    </label>
                    <label className="text-xs text-zinc-600">
                      Until
                      <input type="time" className={timeInput} value={d.breakEnd} onChange={(e) => set(i, { breakEnd: e.target.value })} />
                    </label>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-1 space-y-3">
        <ResultNote result={result} />
        <Button
          type="button"
          variant="accent"
          className="h-12 w-full text-base"
          loading={pending}
          onClick={() =>
            run(() =>
              saveHours(
                details.venue.id,
                days.map((d) => ({
                  day: d.day,
                  closed: d.closed,
                  open: d.open,
                  close: d.close,
                  breakStart: d.hasBreak ? d.breakStart : null,
                  breakEnd: d.hasBreak ? d.breakEnd : null,
                }))
              )
            )
          }
        >
          {pending ? "Saving…" : "Save opening hours"}
        </Button>
      </div>
    </section>
  );
}

const BLOCK_TYPES = [
  { value: "HOLIDAY", label: "Holiday" },
  { value: "MAINTENANCE", label: "Repairs or cleaning" },
  { value: "SPECIAL_CLOSURE", label: "Closed for an event" },
  { value: "MANUAL_BLOCK", label: "Blocked by me" },
] as const;

const typeLabel = (t: string) => BLOCK_TYPES.find((b) => b.value === t)?.label ?? "Blocked";

/** India time, whatever the phone's own time zone. */
const ist = (date: string, time: string) => `${date}T${time}:00+05:30`;
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const todayIst = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

function BlockRow({ venueId, block }: { venueId: string; block: OwnerBlock }) {
  const { pending, result, run } = useAction();
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-black">{block.reason || typeLabel(block.block_type)}</span>
          <span className="block text-xs text-zinc-600">
            {when(block.start_at)} – {when(block.end_at)}
          </span>
        </span>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => removeBlock(venueId, block.id))}
          aria-label="Unblock this time"
          className="-mr-3 flex h-11 w-11 items-center justify-center rounded-full text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>
      {result && !result.ok && <ResultNote result={result} />}
    </li>
  );
}

function Blocks({ details }: { details: OwnerVenueDetails }) {
  const [type, setType] = useState<string>("HOLIDAY");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(todayIst());
  const [allDay, setAllDay] = useState(true);
  const [from, setFrom] = useState("06:00");
  const [to, setTo] = useState("09:00");
  const { pending, result, run } = useAction();

  return (
    <section className="rounded-2xl border border-black/10 bg-white p-4">
      <p className="text-sm font-bold text-black">Block a day or time</p>
      <p className="mt-0.5 text-xs text-zinc-600">For holidays, repairs or private events. Players can&apos;t book a blocked time.</p>

      {details.blocks.length > 0 && (
        <ul className="mt-2 divide-y divide-black/5">
          {details.blocks.map((b) => (
            <BlockRow key={b.id} venueId={details.venue.id} block={b} />
          ))}
        </ul>
      )}

      <form
        className="mt-4 space-y-4 border-t border-black/10 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          // India has no daylight saving, so a day is always 24 hours.
          const end = allDay ? new Date(new Date(ist(date, "00:00")).getTime() + 86_400_000).toISOString() : ist(date, to);
          run(
            () => addBlock({ venueId: details.venue.id, type: type as (typeof BLOCK_TYPES)[number]["value"], reason: reason.trim() || null, start: ist(date, allDay ? "00:00" : from), end }),
            (r) => r.ok && setReason("")
          );
        }}
      >
        <div>
          <p id="b-type" className={fieldLabel}>Why</p>
          <Select labelledBy="b-type" value={type} onChange={setType} options={BLOCK_TYPES.map((b) => ({ value: b.value, label: b.label }))} />
        </div>
        <div>
          <label htmlFor="b-reason" className={fieldLabel}>Note for players <span className="font-normal text-zinc-500">(optional)</span></label>
          <input id="b-reason" className={fieldInput} value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Pongal holiday" />
        </div>
        <div>
          <label htmlFor="b-date" className={fieldLabel}>Date</label>
          <input id="b-date" type="date" min={todayIst()} className={fieldInput} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <label className="-mt-3 mb-1 flex min-h-11 cursor-pointer items-center gap-2 text-sm text-black">
          <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="h-5 w-5 accent-[#FF5500]" />
          The whole day
        </label>
        {!allDay && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-zinc-600">
              From
              <input type="time" className={timeInput} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="text-xs text-zinc-600">
              Until
              <input type="time" className={timeInput} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
        )}
        <ResultNote result={result} />
        <Button type="submit" variant="outline" className="h-12 w-full text-base" loading={pending}>
          <CalendarOff className="h-5 w-5 text-zinc-500" /> {pending ? "Blocking…" : "Block this time"}
        </Button>
      </form>
    </section>
  );
}

export function HoursEditor({ details }: { details: OwnerVenueDetails[] }) {
  const [venueId, setVenueId] = useState(details[0]?.venue.id ?? "");
  const current = details.find((d) => d.venue.id === venueId) ?? details[0];
  if (!current) return null;
  return (
    <div className="space-y-3">
      <VenueChips venues={details.map((d) => d.venue)} value={current.venue.id} onChange={setVenueId} />
      {/* key: a fresh editor for each venue */}
      <WeekEditor key={`w-${current.venue.id}`} details={current} />
      <Blocks key={`b-${current.venue.id}`} details={current} />
    </div>
  );
}
