"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";
import { PriceTag } from "@/components/ui/price-tag";
import { StepProgress } from "@/components/ui/step-progress";
import { BookingOffers } from "@/components/customer/booking-offers";
import { placesPaidFor } from "@/lib/invites";
import { BookingConfirmed } from "@/components/customer/booking-confirmed";
import {
  PayMethodPicker,
  PaymentProblem,
  PaymentProgress,
  type PaymentProblemKind,
} from "@/components/customer/payment-status";
import { readBookingPrefs, saveBookingPrefs } from "@/lib/booking-prefs";
import { readBookingDraft, saveBookingDraft, type PayMethod } from "@/lib/booking-draft";
import { evaluateCoupon, findCoupon } from "@/lib/coupons";
import { CONVENIENCE_FEE, FREE_BOOKINGS, PLATFORM_FEE_PERCENT } from "@/lib/fees";
import { clearClaimedCode, readClaimedCode } from "@/lib/claimed-code";

import Link from "next/link";
import { ShieldCheck, AlertCircle, CheckCircle2, Coins, Minus, Plus } from "lucide-react";
import { explainBookingError, type BookingAlert } from "@/lib/booking-error";
import { clampPlayers, MIN_BOOKING_PLAYERS, playerLimits } from "@/lib/players";
import { Switch } from "@/components/ui/switch";
import { coinsUsable } from "@/lib/wallet";
import { Button } from "@/components/ui/button";
import { calculateBookingPrice } from "@/services/pricing.service";
import { publishSelectedSlot } from "@/lib/selected-slot";
import { formatINR } from "@/lib/utils";
import type { VenueSummary } from "@/types";

const stepButton =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-black hover:bg-zinc-100 disabled:text-zinc-300 disabled:hover:bg-transparent cursor-pointer disabled:cursor-not-allowed";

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

// Made once and kept: making a formatter is slow, and this screen redraws on every tap.
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" });
const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false });

function getTodayIST(): string {
  return dayFormat.format(new Date());
}

function getTomorrowIST(): string {
  return dayFormat.format(new Date(Date.now() + 24 * 60 * 60 * 1000));
}

function getCurrentHourIST(): number {
  const parts = hourFormat.formatToParts(new Date());
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  return Number(hourStr) % 24;
}

export function BookingWidget({
  venue,
  coinBalance = 0,
  pastBookings = 0,
}: {
  venue: VenueSummary;
  coinBalance?: number;
  /** Bookings this player already made: the first few have no convenience fee. */
  pastBookings?: number;
}) {
  const router = useRouter();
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
  const [players, setPlayers] = useState(MIN_BOOKING_PLAYERS);
  // 0 choose slot · 1 holding slot · 2 paying · 3 confirmed
  const [phase, setPhase] = useState(0);
  const submitting = phase === 1 || phase === 2;
  // Blocks a second tap before React re-renders the disabled button.
  const busyRef = useRef(false);
  const [alert, setAlert] = useState<BookingAlert | null>(null);
  const [problem, setProblem] = useState<{ kind: PaymentProblemKind; detail?: string } | null>(null);
  const [confirmed, setConfirmed] = useState<{ bookingId: string; ref: string; pendingApproval: boolean; paid: number; saved: number } | null>(null);
  const [coupon, setCoupon] = useState<string | null>(null);
  const [useCoins, setUseCoins] = useState(false);
  /** Tried to pay with coins without having any. */
  const [noCoins, setNoCoins] = useState(false);
  const [claimed, setClaimed] = useState<string | null>(null);
  const [method, setMethod] = useState<PayMethod>("upi");
  /** Slot is held but the server didn't accept the offer: ask before paying full price. */
  const [heldWithoutOffer, setHeldWithoutOffer] = useState<{ bookingId: string; ref: string; total: number; reason: string } | null>(null);

  // Smart defaults: the booking left half-done here, else the last booking's picks.
  // Storage exists only in the browser, so this runs right after mount.
  const [prefsChecked, setPrefsChecked] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const prefs = readBookingPrefs();
      const forVenue = prefs?.byVenue[venue.id];
      const startHour = forVenue?.startHour ?? prefs?.lastStartHour;
      const lastPlayers = forVenue?.players ?? prefs?.lastPlayers;
      if (forVenue && venue.resources.some((r) => r.id === forVenue.resourceId)) setSelectedResourceId(forVenue.resourceId);
      if (forVenue && venue.pricing_rules.some((r) => r.id === forVenue.ruleId)) setSelectedRuleId(forVenue.ruleId);
      if (startHour !== undefined) {
        const idx = TIME_SLOTS.findIndex((t) => t.startHour === startHour && t.startHour > currentHourIST);
        if (idx >= 0) setSelectedSlotIdx(idx);
      }
      if (lastPlayers) setPlayers(lastPlayers);
      if (forVenue || startHour !== undefined || lastPlayers) setPrefilled(true);

      // A booking left half-done here wins over older defaults.
      const draft = readBookingDraft(venue.id);
      if (draft) {
        if (venue.resources.some((r) => r.id === draft.resourceId)) setSelectedResourceId(draft.resourceId);
        if (venue.pricing_rules.some((r) => r.id === draft.ruleId)) setSelectedRuleId(draft.ruleId);
        if (draft.date >= defaultDate) {
          const idx = TIME_SLOTS.findIndex(
            (t) => t.startHour === draft.startHour && (draft.date !== defaultDate || t.startHour > currentHourIST)
          );
          if (idx >= 0) {
            setSelectedDate(draft.date);
            setSelectedSlotIdx(idx);
          }
        }
        setPlayers(draft.players);
        setMethod(draft.method);
        setRestored(true);
      }
      // A claimed offer is listed first. Offers only ever apply when the player taps Apply.
      setClaimed(findCoupon(readClaimedCode())?.code ?? null);
      setPrefsChecked(true);
    }, 0);
    return () => window.clearTimeout(t);
    // Read once per arena; later changes are the player's own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venue.id]);

  const selectedRule =
    venue.pricing_rules.find((r) => r.id === selectedRuleId) ??
    venue.pricing_rules[0];
  const selectedResource =
    venue.resources.find((r) => r.id === selectedResourceId) ?? venue.resources[0];
  // Always within what this court allows, also after switching courts or coming back to an older pick.
  const limits = playerLimits(selectedResource?.capacity ?? 1);
  const participantCount = clampPlayers(players, selectedResource?.capacity ?? 1);
  const slot = TIME_SLOTS[selectedSlotIdx];

  const startAt = useMemo(() => {
    const startH = String(slot.startHour).padStart(2, "0");
    return new Date(`${selectedDate}T${startH}:00:00+05:30`);
  }, [selectedDate, slot.startHour]);

  const endAt = useMemo(() => {
    const endH = String(slot.endHour).padStart(2, "0");
    return new Date(`${selectedDate}T${endH}:00:00+05:30`);
  }, [selectedDate, slot.endHour]);

  const fullPrice = useMemo(() => {
    if (!selectedRule) return null;
    return calculateBookingPrice({ rule: selectedRule, startAt, endAt, participantCount, pastBookings });
  }, [selectedRule, startAt, endAt, participantCount, pastBookings]);

  const couponCtx = useMemo(
    () => ({ baseAmount: fullPrice?.base_amount ?? 0, startAt, categorySlug: venue.category_slug }),
    [fullPrice, startAt, venue.category_slug]
  );
  const couponDef = findCoupon(coupon);
  const couponResult = couponDef ? evaluateCoupon(couponDef, couponCtx) : null;
  const discount = couponResult?.ok ? couponResult.discount : 0;

  const breakdown = useMemo(() => {
    if (!selectedRule) return null;
    return calculateBookingPrice({ rule: selectedRule, startAt, endAt, participantCount, pastBookings, discountAmount: discount });
  }, [selectedRule, startAt, endAt, participantCount, pastBookings, discount]);
  // Coins come off after the offer, up to half the booking; the server does the same sum.
  const coinsOff = useCoins && breakdown ? coinsUsable(coinBalance, breakdown.total_amount) : 0;
  const payable = breakdown ? Math.round((breakdown.total_amount - coinsOff) * 100) / 100 : 0;

  // Remember the booking in progress, so leaving and coming back keeps it.
  useEffect(() => {
    if (!prefsChecked || phase === 3) return;
    saveBookingDraft(venue.id, {
      resourceId: selectedResourceId,
      ruleId: selectedRuleId,
      date: selectedDate,
      startHour: slot.startHour,
      players: participantCount,
      method,
    });
  }, [prefsChecked, phase, venue.id, selectedResourceId, selectedRuleId, selectedDate, slot.startHour, participantCount, method]);

  // Let the phone's bottom bar show this slot's price (one price on the page, not two).
  useEffect(() => {
    if (!breakdown) return;
    publishSelectedSlot({
      venueId: venue.id,
      label: slot.label,
      price: payable,
      peak: Boolean(breakdown.is_peak || breakdown.is_weekend),
    });
  }, [breakdown, payable, slot.label, venue.id]);
  useEffect(() => () => publishSelectedSlot(null), []);

  function resetForNewTry() {
    setAlert(null);
    setProblem(null);
    setHeldWithoutOffer(null);
  }

  async function pay(hold: { bookingId: string; ref: string; total: number }, saved: number) {
    setPhase(2);
    try {
      // Test switch for the simulated gateway: add ?pp-test=decline to the page address.
      const simulateSuccess = !new URLSearchParams(window.location.search).has("pp-test");
      const payRes = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: hold.bookingId, simulateSuccess }),
      });
      const payData = await payRes.json().catch(() => ({}));
      if (!payRes.ok) {
        setPhase(0);
        setProblem({ kind: "failed", detail: explainPaymentError(payData.error) });
        return;
      }
      if (payData.payment?.paymentStatus === "FAILED") {
        setPhase(0);
        setProblem({ kind: "declined" });
        return;
      }
      saveBookingPrefs(venue.id, {
        resourceId: selectedResource!.id,
        ruleId: selectedRule!.id,
        startHour: slot.startHour,
        players: participantCount,
      });
      setCoupon(null);
      setConfirmed({
        bookingId: hold.bookingId,
        ref: hold.ref,
        pendingApproval: payData.payment?.bookingStatus === "PENDING_APPROVAL",
        paid: hold.total,
        saved,
      });
      setPhase(3);
      clearClaimedCode();
      // So My bookings, Wallet and Home know about it straight away.
      router.refresh();
    } catch {
      setPhase(0);
      setProblem({ kind: "lost" });
    } finally {
      busyRef.current = false;
    }
  }

  async function handleConfirmBooking() {
    if (busyRef.current || !selectedResource || !selectedRule) return;
    if (selectedDate === defaultDate && slot.startHour <= currentHourIST) {
      setAlert({ kind: "past", text: "That time has already passed today." });
      return;
    }
    busyRef.current = true;
    resetForNewTry();
    setPhase(1);

    const sendCoupon = couponResult?.ok ? couponDef!.code : undefined;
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
          couponCode: sendCoupon,
          useCoins: coinsOff > 0 || undefined,
        }),
      });
      const holdData = await holdRes.json().catch(() => ({}));
      if (!holdRes.ok) {
        setPhase(0);
        setAlert(explainBookingError(holdData.error, holdRes.status));
        busyRef.current = false;
        return;
      }
      const hold = {
        bookingId: holdData.booking.booking_id as string,
        ref: holdData.booking.booking_reference as string,
        total: Number(holdData.booking.total_amount),
      };
      if (sendCoupon && !holdData.coupon?.applied) {
        // Don't charge full price without asking first.
        setPhase(0);
        setHeldWithoutOffer({ ...hold, reason: holdData.coupon?.reason ?? "The offer couldn't be added." });
        busyRef.current = false;
        return;
      }
      const coinsApplied = holdData.coins?.applied ? Number(holdData.coins.coins) : 0;
      if (coinsOff > 0 && !coinsApplied) {
        setPhase(0);
        setHeldWithoutOffer({ ...hold, reason: `Coins couldn't be used: ${holdData.coins?.reason ?? "please try again."}` });
        busyRef.current = false;
        return;
      }
      await pay(hold, (holdData.coupon?.applied ? Number(holdData.coupon.discount) : 0) + coinsApplied);
    } catch {
      setPhase(0);
      setAlert({ kind: "network", text: "Couldn't reach PlayPort, so nothing was booked and no money was taken." });
      busyRef.current = false;
    }
  }

  function payWithoutOffer() {
    if (!heldWithoutOffer || busyRef.current) return;
    busyRef.current = true;
    const hold = heldWithoutOffer;
    setHeldWithoutOffer(null);
    // Only drop what failed: a coupon that did apply is already in the held total.
    if (hold.reason.startsWith("Coins")) setUseCoins(false);
    else setCoupon(null);
    void pay(hold, 0);
  }

  function pickAnotherWayToPay() {
    setProblem(null);
    setMethod((m) => (m === "upi" ? "card" : "upi"));
    document.getElementById("bw-pay")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function runAlertAction(kind: BookingAlert["kind"]) {
    if (kind === "slot" || kind === "past") {
      document.getElementById("bw-slots")?.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      void handleConfirmBooking();
    }
  }

  const places = placesPaidFor(selectedRule?.pricing_model, selectedResource?.capacity ?? 1, participantCount);
  const savedNow = fullPrice && breakdown ? Math.max(0, fullPrice.total_amount - payable) : 0;

  return (
    // On laptops the card is never taller than the screen: it stays put while the page moves,
    // its own details scroll inside it, and the pay button is always in view.
    <div className="rounded-2xl border border-black/10 bg-white p-4 sm:p-6 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:pb-0 lg:[scrollbar-color:rgb(128_128_128/0.45)_transparent] lg:[scrollbar-width:thin]">
      <div className="flex items-center justify-between border-b border-black/5 pb-4">
        <div>
          <span className="mb-1 block text-xs font-medium text-zinc-600">Starts at</span>
          <PriceTag
            price={venue.starting_price}
            original={venue.original_price}
            size="lg"
            unit={selectedRule?.pricing_model.toLowerCase().replace(/^(court_)?hourly$/, "hr").replace("_", " ") ?? "slot"}
          />
        </div>
        <span className="shrink-0 text-xs text-zinc-600">Times in IST</span>
      </div>

      <div className="mt-4">
        <StepProgress steps={["Pick slot", "Hold slot", "Pay", "Done"]} current={phase} />
      </div>

      {phase === 3 && confirmed ? (
        <div className="lg:pb-6">
        <BookingConfirmed
          pendingApproval={confirmed.pendingApproval}
          bookingRef={confirmed.ref}
          venueName={venue.name}
          venueAddress={`${venue.address_line}, ${venue.locality}, ${venue.city}`}
          lat={venue.latitude}
          lng={venue.longitude}
          court={selectedResource?.name ?? "Court"}
          start={startAt}
          end={endAt}
          paid={confirmed.paid}
          saved={confirmed.saved}
          invite={
            places >= 2
              ? {
                  id: confirmed.bookingId,
                  venueId: venue.id,
                  venueName: venue.name,
                  categorySlug: venue.category_slug,
                  court: selectedResource?.name ?? "Court",
                  start_at: startAt.toISOString(),
                  end_at: endAt.toISOString(),
                  paid: Math.round(confirmed.paid),
                  places,
                }
              : null
          }
          onBookAnother={() => {
            setPhase(0);
            setConfirmed(null);
          }}
        />
        </div>
      ) : submitting ? (
        <div className="mt-4 lg:pb-6">
          <PaymentProgress stage={phase === 1 ? "hold" : "pay"} method={method} />
        </div>
      ) : (
      <div className="mt-4 space-y-4">
        {(restored || prefilled) && (
          <p className="flex items-center gap-1.5 rounded-xl bg-brand-tint px-3 py-2 text-xs font-medium text-black">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            {restored
              ? `We kept your choices from last time. Change anything below.`
              : "Pre-filled from your last booking. Change anything below."}
          </p>
        )}
        <div>
          <p id="bw-resource" className="mb-1.5 block text-[13px] font-semibold text-black">
            Court
          </p>
          <Select
            labelledBy="bw-resource"
            value={selectedResourceId}
            onChange={setSelectedResourceId}
            options={venue.resources.map((res) => ({
              value: res.id,
              label: res.name,
            }))}
          />
        </div>

        {venue.pricing_rules.length > 1 && (
          <div>
            <p id="bw-plan" className="mb-1.5 block text-[13px] font-semibold text-black">
              Plan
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

        <div className="grid grid-cols-[3fr_2fr] gap-3">
          <div className="min-w-0">
            <label className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-black">
              Date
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
              className="h-11 w-full rounded-full border border-black/15 px-3 text-sm font-medium"
            />
          </div>
          <div>
            <p id="bw-players" className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-black">
              Players
            </p>
            <div role="group" aria-labelledby="bw-players" className="flex h-11 items-center justify-between rounded-full border border-black/15">
              <button
                type="button"
                aria-label="One player less"
                disabled={participantCount <= limits.min}
                onClick={() => setPlayers(participantCount - 1)}
                className={stepButton}
              >
                <Minus className="h-4 w-4" strokeWidth={2.5} aria-hidden />
              </button>
              <output aria-live="polite" className="text-base font-semibold text-black tabular-nums">
                {participantCount}
              </output>
              <button
                type="button"
                aria-label="One player more"
                disabled={participantCount >= limits.max}
                onClick={() => setPlayers(participantCount + 1)}
                className={stepButton}
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden />
              </button>
            </div>
          </div>
        </div>

        <div id="bw-slots">
          <label className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-black">
            Time
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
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
                  className={`rounded-xl border min-h-11 px-1 py-2 text-[13px] font-semibold whitespace-nowrap tabular-nums max-[359px]:text-xs transition-colors ${
                    isPastSlot
                      ? "border-black/10 bg-zinc-100 text-zinc-500 cursor-not-allowed line-through"
                      : selectedSlotIdx === idx
                      ? "border-brand bg-brand text-white shadow-xs cursor-pointer"
                      : "border-black/10 bg-white text-zinc-700 hover:border-black/30 cursor-pointer"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <BookingOffers
          ctx={couponCtx}
          applied={coupon}
          claimed={claimed}
          onApply={setCoupon}
          onRemove={() => setCoupon(null)}
        />

        {breakdown && fullPrice && (
          <div className="space-y-2 rounded-2xl border border-black/10 bg-zinc-50 p-4 text-sm text-zinc-700">
            <div className="flex items-center justify-between">
              <span>Court price {breakdown.is_weekend ? "(weekend)" : breakdown.is_peak ? "(peak hour)" : ""}</span>
              <span className="font-semibold tabular-nums text-black">{formatINR(breakdown.base_amount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Platform fee ({PLATFORM_FEE_PERCENT}%)</span>
              <span className="font-semibold tabular-nums text-black">{formatINR(breakdown.platform_fee)}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span>
                Convenience fee
                {breakdown.convenience_fee === 0 && (
                  <span className="block text-xs text-zinc-500">Free on your first {FREE_BOOKINGS} bookings</span>
                )}
              </span>
              {breakdown.convenience_fee > 0 ? (
                <span className="font-semibold tabular-nums text-black">{formatINR(breakdown.convenience_fee)}</span>
              ) : (
                <span className="flex items-baseline gap-1.5 font-semibold text-emerald-700">
                  <s className="font-medium tabular-nums text-zinc-500">{formatINR(CONVENIENCE_FEE)}</s> Free
                </span>
              )}
            </div>
            {discount > 0 && (
              <div className="flex items-center justify-between font-semibold text-emerald-700">
                <span>{couponDef!.code} offer</span>
                <span className="tabular-nums">− {formatINR(discount)}</span>
              </div>
            )}
            {couponDef && couponResult && !couponResult.ok && (
              <p className="rounded-lg bg-white px-2.5 py-2 text-xs text-zinc-700">
                <strong className="text-black">{couponDef.code} doesn&apos;t apply to this slot.</strong> {couponResult.reason}
              </p>
            )}
            {coinsOff > 0 && (
              <div className="flex items-center justify-between font-semibold text-emerald-700">
                <span>PlayPort Coins</span>
                <span className="tabular-nums">− {formatINR(coinsOff)}</span>
              </div>
            )}
            <div className="flex items-end justify-between border-t border-black/10 pt-2.5">
              <span className="font-bold text-black">Total payable</span>
              <span className="flex items-baseline gap-2">
                {savedNow > 0 && (
                  <span className="text-sm font-medium tabular-nums text-zinc-500 line-through">{formatINR(fullPrice.total_amount)}</span>
                )}
                <span className="text-lg font-bold tabular-nums text-black">{formatINR(payable)}</span>
              </span>
            </div>
            {savedNow > 0 && (
              <p className="text-[13px] font-semibold text-emerald-700">
                You save {formatINR(savedNow)} on this booking
              </p>
            )}
          </div>
        )}

        {breakdown && (
          <div className="rounded-2xl border border-black/10 bg-zinc-50 p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white max-[359px]:hidden text-zinc-700">
              <Coins className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-black">Use wallet coins</span>
              <span className="block text-xs text-zinc-500">
                {coinBalance > 0
                  ? useCoins
                    ? `${formatINR(coinsOff)} off · ${formatINR(coinBalance - coinsOff)} left after this`
                    : `You have ${formatINR(coinBalance)} · up to half the booking`
                  : "No coins in your wallet"}
              </span>
            </span>
            <Switch
              label="Use wallet coins"
              checked={useCoins && coinBalance > 0}
              onChange={(on) => (coinBalance > 0 ? setUseCoins(on) : setNoCoins(true))}
            />
          </div>
          {noCoins && coinBalance <= 0 && (
            <p role="alert" className="animate-fade-up mt-3 border-t border-black/10 pt-3 text-[13px] text-black">
              <strong>You have no coins to use.</strong> Play a game and 5% of what you pay comes back as coins.{" "}
              <Link href="/wallet" className="font-semibold text-brand underline-offset-4 hover:underline">
                Open wallet
              </Link>
            </p>
          )}
          </div>
        )}

        <PayMethodPicker value={method} onChange={setMethod} />

        <div className="flex items-start gap-2 rounded-2xl border border-black/10 bg-zinc-50 p-4 text-xs text-zinc-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-zinc-500 mt-0.5" />
          <span>
            <strong className="text-black">Your slot is held for 10 minutes</strong> while you pay. No one else
            can book it.
          </span>
        </div>

        <div className="space-y-4 lg:sticky lg:bottom-0 lg:z-2 lg:-mx-6 lg:border-t lg:border-black/10 lg:bg-white lg:px-6 lg:py-4">
        {problem && (
          <PaymentProblem
            kind={problem.kind}
            method={method}
            detail={problem.detail}
            onRetry={handleConfirmBooking}
            onOtherMethod={pickAnotherWayToPay}
          />
        )}

        {/* The main button keeps its place; anything that went wrong shows just below it. */}
        {!problem && (
          <Button
            type="button"
            variant="accent"
            size="lg"
            className="w-full px-3 max-[359px]:text-sm"
            onClick={heldWithoutOffer ? payWithoutOffer : handleConfirmBooking}
          >
            {heldWithoutOffer
              ? `Pay ${formatINR(heldWithoutOffer.total)} without the offer`
              : breakdown
                ? `Pay ${formatINR(payable)} and book`
                : "Book slot"}
          </Button>
        )}

        {heldWithoutOffer && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4" role="alert">
            <p className="text-sm font-bold text-black">Your offer couldn&apos;t be added</p>
            <p className="mt-1 text-sm text-zinc-800">
              {heldWithoutOffer.reason} Your slot is held for 10 minutes. Nothing has been charged yet.
            </p>
            <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => setHeldWithoutOffer(null)}>
              Keep the offer and try later
            </Button>
          </div>
        )}

        {alert && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900" role="alert">
            <p className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{alert.text}</span>
            </p>
            {alert.kind === "signin" ? (
              <Link
                href={`/login?next=/venues/${venue.slug}`}
                className="mt-3 inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-bold text-white"
              >
                Sign in to book
              </Link>
            ) : alert.kind === "closed" ? (
              <Link href="/arenas/all" className="mt-3 inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-bold text-white">
                See other arenas
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => runAlertAction(alert.kind)}
                className="mt-3 inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-bold text-white active:scale-95 transition-transform cursor-pointer"
              >
                {alert.kind === "slot" || alert.kind === "past"
                  ? "Pick another time"
                  : "Try again"}
              </button>
            )}
          </div>
        )}
        </div>
      </div>
      )}
    </div>
  );
}

/** Payment errors from the gateway, said plainly. */
function explainPaymentError(raw: string | undefined): string {
  const msg = (raw ?? "").toLowerCase();
  if (msg.includes("expired")) return "Your 10-minute hold on the slot ran out before the payment finished, so the slot was released.";
  if (msg.includes("status")) return "This booking was already paid or cancelled.";
  return "The payment was cancelled before it completed.";
}
