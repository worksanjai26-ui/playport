"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Select } from "@/components/ui/select";
import { PriceTag } from "@/components/ui/price-tag";
import { CheckmarkDraw } from "@/components/ui/checkmark-draw";
import { StepProgress } from "@/components/ui/step-progress";
import { readBookingPrefs, readPrefsRaw, saveBookingPrefs } from "@/lib/booking-prefs";

const noopSubscribe = () => () => {};
import Link from "next/link";
import { Calendar, Clock, Users, ShieldCheck, AlertCircle, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { calculateBookingPrice } from "@/services/pricing.service";
import { publishSelectedSlot } from "@/lib/selected-slot";
import { formatINR } from "@/lib/utils";
import type { VenueSummary } from "@/types";

const TIME_SLOTS = [
  { label: "06:00 – 07:00 AM", startHour: 6, endHour: 7 },
  { label: "07:00 – 08:00 AM", startHour: 7, endHour: 8 },
  { label: "08:00 – 09:00 AM", startHour: 8, endHour: 9 },
  { label: "04:00 – 05:00 PM", startHour: 16, endHour: 17 },
  { label: "05:00 – 06:00 PM", startHour: 17, endHour: 18 },
  { label: "06:00 – 07:00 PM", startHour: 18, endHour: 19 },
  { label: "07:00 – 08:00 PM", startHour: 19, endHour: 20 },
  { label: "08:00 – 09:00 PM", startHour: 20, endHour: 21 },
];

function getTodayIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getTomorrowIST(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + 24 * 60 * 60 * 1000));
}

function getCurrentHourIST(): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  return Number(hourStr) % 24;
}

export function BookingWidget({ venue }: { venue: VenueSummary }) {
  const defaultDate = getTodayIST();
  const currentHourIST = getCurrentHourIST();
  const hasSlotToday = TIME_SLOTS.some((s) => s.startHour > currentHourIST);
  const [selectedResourceId, setSelectedResourceId] = useState(
    venue.resources[0]?.id ?? ""
  );
  const [selectedRuleId, setSelectedRuleId] = useState(
    venue.pricing_rules[0]?.id ?? ""
  );
  const [selectedDate, setSelectedDate] = useState(
    hasSlotToday ? defaultDate : getTomorrowIST()
  );
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(() => {
    if (!hasSlotToday) return 5;
    const firstValid = TIME_SLOTS.findIndex((s) => s.startHour > currentHourIST);
    return firstValid >= 0 ? firstValid : 5;
  });
  const [participantCount, setParticipantCount] = useState(2);
  // 0 choose slot · 1 holding slot · 2 paying · 3 confirmed
  const [phase, setPhase] = useState(0);
  const submitting = phase === 1 || phase === 2;
  const [error, setError] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  // Smart defaults from the last booking (read once on the client, applied during render).
  const [prefsChecked, setPrefsChecked] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  // Server and hydration render see null, so markup matches; the client then reads storage.
  const prefsRaw = useSyncExternalStore(noopSubscribe, readPrefsRaw, () => null);
  if (!prefsChecked && prefsRaw !== null) {
    setPrefsChecked(true);
    const prefs = readBookingPrefs();
    const forVenue = prefs?.byVenue[venue.id];
    const startHour = forVenue?.startHour ?? prefs?.lastStartHour;
    const players = forVenue?.players ?? prefs?.lastPlayers;
    if (forVenue && venue.resources.some((r) => r.id === forVenue.resourceId)) {
      setSelectedResourceId(forVenue.resourceId);
    }
    if (forVenue && venue.pricing_rules.some((r) => r.id === forVenue.ruleId)) {
      setSelectedRuleId(forVenue.ruleId);
    }
    if (startHour !== undefined) {
      const idx = TIME_SLOTS.findIndex((t) => t.startHour === startHour && t.startHour > currentHourIST);
      if (idx >= 0) setSelectedSlotIdx(idx);
    }
    if (players) setParticipantCount(players);
    if (forVenue || startHour !== undefined || players) setPrefilled(true);
  }

  const selectedRule =
    venue.pricing_rules.find((r) => r.id === selectedRuleId) ??
    venue.pricing_rules[0];
  const selectedResource =
    venue.resources.find((r) => r.id === selectedResourceId) ?? venue.resources[0];
  const slot = TIME_SLOTS[selectedSlotIdx];

  const startAt = useMemo(() => {
    const startH = String(slot.startHour).padStart(2, "0");
    return new Date(`${selectedDate}T${startH}:00:00+05:30`);
  }, [selectedDate, slot.startHour]);

  const endAt = useMemo(() => {
    const endH = String(slot.endHour).padStart(2, "0");
    return new Date(`${selectedDate}T${endH}:00:00+05:30`);
  }, [selectedDate, slot.endHour]);

  const breakdown = useMemo(() => {
    if (!selectedRule) return null;
    return calculateBookingPrice({
      rule: selectedRule,
      startAt,
      endAt,
      participantCount,
    });
  }, [selectedRule, startAt, endAt, participantCount]);

  // Let the phone's bottom bar show this slot's price (one price on the page, not two).
  useEffect(() => {
    if (!breakdown) return;
    publishSelectedSlot({
      venueId: venue.id,
      label: slot.label,
      price: breakdown.total_amount,
      peak: Boolean(breakdown.is_peak || breakdown.is_weekend),
    });
  }, [breakdown, slot.label, venue.id]);
  useEffect(() => () => publishSelectedSlot(null), []);

  async function handleConfirmBooking() {
    if (!selectedResource || !selectedRule) return;
    if (selectedDate === defaultDate && slot.startHour <= currentHourIST) {
      setError("That time slot has already passed today. Pick a later slot or tomorrow.");
      return;
    }
    setPhase(1);
    setError(null);
    setConfirmedRef(null);

    try {
      const idempotencyKey = `web-${venue.id}-${selectedResource.id}-${startAt.toISOString()}-${Date.now()}`;
      const holdRes = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: venue.id,
          resourceId: selectedResource.id,
          pricingRuleId: selectedRule.id,
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          participantCount,
          idempotencyKey,
        }),
      });

      const holdData = await holdRes.json();
      if (!holdRes.ok) {
        setPhase(0);
        setError(explainBookingError(holdData.error, holdRes.status));
        return;
      }
      setPhase(2);

      const payRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: holdData.booking.booking_id,
          simulateSuccess: true,
        }),
      });
      const payData = await payRes.json();
      if (!payRes.ok) {
        setPhase(0);
        setError(
          `${payData.error ?? "The payment didn't go through"}. You haven't been charged. Tap Book again to retry, or pick another slot.`
        );
        return;
      }

      saveBookingPrefs(venue.id, {
        resourceId: selectedResource.id,
        ruleId: selectedRule.id,
        startHour: slot.startHour,
        players: participantCount,
      });
      setConfirmedRef(holdData.booking.booking_reference);
      setPhase(3);
    } catch {
      setPhase(0);
      setError("Couldn't reach PlayPort. Check your internet connection and tap Book again. You haven't been charged.");
    }
  }

  return (
    <div className="sticky top-24 rounded-3xl border border-black/10 bg-white p-6 shadow-[0_20px_50px_-20px_rgba(9,9,11,0.18)]">
      <div className="flex items-center justify-between border-b border-black/5 pb-4">
        <div>
          <span className="text-xs font-medium text-zinc-600">Starts at</span>
          <PriceTag
            price={venue.starting_price}
            original={venue.original_price}
            size="lg"
            unit={selectedRule?.pricing_model.toLowerCase().replace("_", " ") ?? "slot"}
          />
        </div>
        <Badge variant="accent">IST</Badge>
      </div>

      <div className="mt-4">
        <StepProgress steps={["Pick slot", "Hold", "Pay", "Done"]} current={phase} />
      </div>

      {phase === 3 && confirmedRef ? (
        <div className="animate-fade-up mt-6 text-center" role="status">
          <CheckmarkDraw />
          <h3 className="mt-4 text-xl font-bold text-black">You&apos;re booked!</h3>
          <p className="mt-1 text-sm text-zinc-700">
            {selectedResource?.name} · {slot.label}
          </p>
          <p className="mt-1 text-xs text-zinc-600">
            Booking ref <span className="font-semibold text-black tabular-nums">{confirmedRef}</span>
          </p>
          <div className="mt-5 grid gap-2">
            <Link href="/bookings">
              <Button variant="accent" size="lg" className="w-full">View my bookings</Button>
            </Link>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => {
                setPhase(0);
                setConfirmedRef(null);
              }}
            >
              Book another slot
            </Button>
          </div>
        </div>
      ) : (
      <div className="mt-4 space-y-4">
        {prefilled && (
          <p className="flex items-center gap-1.5 rounded-xl bg-brand-tint px-3 py-2 text-xs font-medium text-black">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand" />
            Pre-filled from your last booking. Change anything below.
          </p>
        )}
        <div>
          <p id="bw-resource" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600">
            Resource / Court
          </p>
          <Select
            labelledBy="bw-resource"
            value={selectedResourceId}
            onChange={setSelectedResourceId}
            options={venue.resources.map((res) => ({
              value: res.id,
              label: res.name,
              hint: `Up to ${res.capacity} players`,
            }))}
          />
        </div>

        {venue.pricing_rules.length > 1 && (
          <div>
            <p id="bw-plan" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600">
              Pricing Plan
            </p>
            <Select
              labelledBy="bw-plan"
              value={selectedRuleId}
              onChange={setSelectedRuleId}
              options={venue.pricing_rules.map((r) => ({
                value: r.id,
                label: r.name,
                hint: `${formatINR(r.base_price)} · ${r.pricing_model.toLowerCase().replace(/_/g, " ")}`,
              }))}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-600">
              <Calendar className="h-3.5 w-3.5 text-brand" /> Date
            </label>
            <input
              type="date"
              min={defaultDate}
              value={selectedDate}
              onChange={(e) => {
                const nextDate = e.target.value;
                setSelectedDate(nextDate);
                if (nextDate === defaultDate && slot.startHour <= currentHourIST) {
                  const firstValid = TIME_SLOTS.findIndex((s) => s.startHour > currentHourIST);
                  if (firstValid >= 0) setSelectedSlotIdx(firstValid);
                }
              }}
              className="h-10 w-full rounded-xl border border-black/10 px-3 text-sm font-medium"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-600">
              <Users className="h-3.5 w-3.5 text-brand" /> Players
            </label>
            <input
              type="number"
              min={1}
              max={selectedResource?.capacity ?? 30}
              value={participantCount}
              onChange={(e) => setParticipantCount(Math.max(1, Number(e.target.value)))}
              className="h-10 w-full rounded-xl border border-black/10 px-3 text-sm font-medium"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-600">
            <Clock className="h-3.5 w-3.5 text-brand" /> Time Slots
          </label>
          <div className="grid grid-cols-2 gap-2">
            {TIME_SLOTS.map((s, idx) => {
              const isPastSlot =
                selectedDate === defaultDate && s.startHour <= currentHourIST;
              return (
                <button
                  key={s.label}
                  type="button"
                  disabled={isPastSlot}
                  title={isPastSlot ? "This time has already passed today. Pick a later slot or another date." : undefined}
                  aria-label={isPastSlot ? `${s.label}, unavailable: already passed` : s.label}
                  onClick={() => setSelectedSlotIdx(idx)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold tabular-nums transition-all ${
                    isPastSlot
                      ? "border-black/10 bg-zinc-100 text-zinc-600 cursor-not-allowed line-through"
                      : selectedSlotIdx === idx
                      ? "border-brand bg-[#09090B] text-white shadow-xs cursor-pointer"
                      : "border-black/10 bg-white text-zinc-700 hover:border-zinc-400 cursor-pointer"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        {breakdown && (
          <div className="rounded-2xl bg-zinc-950 p-4 space-y-2 text-xs text-zinc-300">
            <div className="flex items-center justify-between">
              <span>
                Base Rate {breakdown.is_weekend ? "(Weekend)" : breakdown.is_peak ? "(Peak)" : ""}
              </span>
              <span className="font-semibold tabular-nums text-white">
                {formatINR(breakdown.base_amount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Platform Fee &amp; GST (18%)</span>
              <span className="font-semibold tabular-nums text-white">
                {formatINR(breakdown.fees_amount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-emerald-400">
              <span>Discounts</span>
              <span className="tabular-nums">- {formatINR(breakdown.discount_amount)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-zinc-800 pt-2.5 text-sm font-bold text-white">
              <span>Total Payable</span>
              <span className="text-base font-extrabold tabular-nums text-brand">
                {formatINR(breakdown.total_amount)}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-2xl border border-black/10 bg-zinc-50 p-3 text-[11px] text-zinc-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-brand mt-0.5" />
          <span>
            <strong className="text-black">Your slot is held for you.</strong> No one else
            can book it while you check out.
          </span>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p>{error}</p>
              {error.toLowerCase().includes("sign in") && (
                <Link href="/login" className="mt-1 inline-block font-bold underline">
                  Go to Login &rarr;
                </Link>
              )}
            </div>
          </div>
        )}


        <Button
          type="button"
          variant="accent"
          size="lg"
          className="w-full text-base font-bold"
          disabled={submitting}
          onClick={handleConfirmBooking}
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {phase === 1 ? "Holding your slot…" : phase === 2 ? "Confirming payment…" : "Book slot now"}
          {!submitting ? <ArrowRight className="h-4 w-4" strokeWidth={2} /> : null}
        </Button>
        {submitting && (
          <p className="text-center text-xs text-zinc-600" aria-live="polite">
            Keep this page open. This takes a few seconds.
          </p>
        )}
      </div>
      )}
    </div>
  );
}

/** Booking-engine errors rewritten to say what to do next. */
function explainBookingError(raw: string | undefined, status: number): string {
  const msg = (raw ?? "").toLowerCase();
  if (status === 401 || msg.includes("sign in") || msg.includes("auth"))
    return "Sign in to book. Your slot choice stays here while you do.";
  if (msg.includes("overlap") || msg.includes("unavailable") || msg.includes("already") || status === 409)
    return "Someone just took this slot. Pick another time or date and tap Book again.";
  if (msg.includes("capacity") || msg.includes("participant"))
    return "Too many players for this court. Lower the number of players or choose a bigger court.";
  if (msg.includes("past"))
    return "That time has already passed. Pick a later slot.";
  return `${raw ?? "We couldn't hold this slot"}. Try another slot, or tap Book again in a moment.`;
}
