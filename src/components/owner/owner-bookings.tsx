import type { OwnerBooking } from "@/services/owner.service";
import { formatINR } from "@/lib/utils";
import { BookingDecision } from "@/components/owner/booking-decision";

const PAID = new Set(["CONFIRMED", "COMPLETED"]);

const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Splits bookings into the groups the owner screens show, in India time. */
export function summarize(bookings: OwnerBooking[], now = new Date()) {
  const today = dayKey(now);
  const month = today.slice(0, 7);
  const future = (b: OwnerBooking) => b.start_at !== null && new Date(b.start_at) >= now;
  const byStart = (a: OwnerBooking, b: OwnerBooking) => (a.start_at ?? "").localeCompare(b.start_at ?? "");
  const paid = bookings.filter((b) => PAID.has(b.status));
  return {
    today: paid.filter((b) => b.start_at && dayKey(new Date(b.start_at)) === today),
    upcoming: paid.filter((b) => b.status === "CONFIRMED" && future(b)).sort(byStart),
    waiting: bookings.filter((b) => b.status === "PENDING_APPROVAL").sort(byStart),
    past: bookings.filter((b) => !future(b) || ["COMPLETED", "CANCELLED", "REJECTED", "EXPIRED"].includes(b.status)),
    monthEarnings: paid
      .filter((b) => b.start_at && dayKey(new Date(b.start_at)).startsWith(month))
      .reduce((n, b) => n + b.owner_earnings_amount, 0),
    paid,
  };
}

const STATUS: Record<string, { text: string; tone: string }> = {
  CONFIRMED: { text: "Confirmed", tone: "bg-emerald-50 text-emerald-700" },
  COMPLETED: { text: "Played", tone: "bg-zinc-100 text-zinc-700" },
  PENDING_APPROVAL: { text: "Waiting for you", tone: "bg-brand-tint text-brand" },
  PENDING_PAYMENT: { text: "Paying now", tone: "bg-amber-50 text-amber-800" },
  CANCELLED: { text: "Cancelled", tone: "bg-rose-50 text-rose-700" },
  REJECTED: { text: "Declined", tone: "bg-rose-50 text-rose-700" },
  EXPIRED: { text: "Not paid", tone: "bg-zinc-100 text-zinc-600" },
};

export function whenLabel(iso: string | null) {
  if (!iso) return "Time not set";
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function BookingRow({ booking: b }: { booking: OwnerBooking }) {
  const tag = STATUS[b.status] ?? { text: b.status, tone: "bg-zinc-100 text-zinc-700" };
  return (
    <li className="px-4 py-3">
      <div className="flex items-center gap-3">
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-semibold text-black">{b.venue_name}</span>
        <span className="block text-xs text-zinc-700">{whenLabel(b.start_at)}</span>
        <span className="block truncate text-[11px] text-zinc-500">{b.booking_reference}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-sm font-bold tabular-nums text-black">{formatINR(b.total_amount)}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tag.tone}`}>{tag.text}</span>
      </span>
      </div>
      {b.status === "PENDING_APPROVAL" && (
        <div className="mt-2.5">
          <BookingDecision bookingId={b.id} />
        </div>
      )}
    </li>
  );
}
