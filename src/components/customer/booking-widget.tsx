"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Calendar, Clock, Users, ShieldCheck, AlertCircle, CheckCircle2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { calculateBookingPrice } from "@/services/pricing.service";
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

function getCurrentHourIST(): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  return Number(hourStr);
}

export function BookingWidget({ venue }: { venue: VenueSummary }) {
  const defaultDate = getTodayIST();
  const currentHourIST = getCurrentHourIST();
  const [selectedResourceId, setSelectedResourceId] = useState(
    venue.resources[0]?.id ?? ""
  );
  const [selectedRuleId, setSelectedRuleId] = useState(
    venue.pricing_rules[0]?.id ?? ""
  );
  const [selectedDate, setSelectedDate] = useState(defaultDate);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState(() => {
    const firstValid = TIME_SLOTS.findIndex((s) => s.startHour > currentHourIST);
    return firstValid >= 0 ? firstValid : 5;
  });
  const [participantCount, setParticipantCount] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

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

  async function handleConfirmBooking() {
    if (!selectedResource || !selectedRule) return;
    setSubmitting(true);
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
        setError(holdData.error ?? "Unable to create slot hold.");
        return;
      }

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
        setError(payData.error ?? "Test payment verification failed.");
        return;
      }

      setConfirmedRef(holdData.booking.booking_reference);
    } catch {
      setError("Network error while contacting booking engine.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="sticky top-24 rounded-3xl border border-zinc-200 bg-white p-6 shadow-[0_20px_50px_-20px_rgba(9,9,11,0.18)]">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
        <div>
          <span className="text-xs font-medium text-zinc-500">Starts at</span>
          <div className="text-2xl font-extrabold tabular-nums text-[#09090B]">
            {formatINR(venue.starting_price)}
            <span className="text-xs font-medium text-zinc-500">
              {" "}
              / {selectedRule?.pricing_model.toLowerCase().replace("_", " ") ?? "slot"}
            </span>
          </div>
        </div>
        <Badge variant="accent">IST</Badge>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600">
            Resource / Court
          </label>
          <select
            value={selectedResourceId}
            onChange={(e) => setSelectedResourceId(e.target.value)}
            className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm font-semibold text-[#09090B] focus:border-[#FF5500] focus:outline-none"
          >
            {venue.resources.map((res) => (
              <option key={res.id} value={res.id}>
                {res.name} (Max {res.capacity})
              </option>
            ))}
          </select>
        </div>

        {venue.pricing_rules.length > 1 && (
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-600">
              Pricing Plan
            </label>
            <select
              value={selectedRuleId}
              onChange={(e) => setSelectedRuleId(e.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm font-semibold text-[#09090B]"
            >
              {venue.pricing_rules.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {formatINR(r.base_price)} ({r.pricing_model})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-600">
              <Calendar className="h-3.5 w-3.5 text-[#FF5500]" /> Date
            </label>
            <input
              type="date"
              min={defaultDate}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-200 px-3 text-sm font-medium"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-600">
              <Users className="h-3.5 w-3.5 text-[#FF5500]" /> Players
            </label>
            <input
              type="number"
              min={1}
              max={selectedResource?.capacity ?? 30}
              value={participantCount}
              onChange={(e) => setParticipantCount(Math.max(1, Number(e.target.value)))}
              className="h-10 w-full rounded-xl border border-zinc-200 px-3 text-sm font-medium"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-600">
            <Clock className="h-3.5 w-3.5 text-[#FF5500]" /> Time Slots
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
                  onClick={() => setSelectedSlotIdx(idx)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-semibold tabular-nums transition-all ${
                    isPastSlot
                      ? "border-zinc-100 bg-zinc-50 text-zinc-300 cursor-not-allowed line-through"
                      : selectedSlotIdx === idx
                      ? "border-[#FF5500] bg-[#09090B] text-white shadow-xs cursor-pointer"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 cursor-pointer"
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
              <span className="text-base font-extrabold tabular-nums text-[#FF5500]">
                {formatINR(breakdown.total_amount)}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[11px] text-zinc-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF5500] mt-0.5" />
          <span>
            <strong className="text-[#09090B]">Test Transaction Mode:</strong> Uses
            PostgreSQL slot lock + simulated test verification.
          </span>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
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

        {confirmedRef && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            <div>
              <p className="font-bold">Booking Confirmed ({confirmedRef})</p>
              <Link href="/bookings" className="mt-1 inline-block font-bold underline">
                View in My Bookings &rarr;
              </Link>
            </div>
          </div>
        )}

        <Button
          type="button"
          variant="accent"
          size="lg"
          className="w-full font-display text-lg uppercase tracking-wider"
          disabled={submitting}
          onClick={handleConfirmBooking}
        >
          <Zap className="h-4 w-4" />
          {submitting ? "Reserving Slot..." : "Book Slot Now"}
        </Button>
      </div>
    </div>
  );
}
