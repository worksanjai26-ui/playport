/**
 * Booking coupons. The same rules run in the booking widget (to explain them)
 * and on the server (to decide the real discount), so the two never disagree.
 */

export type Coupon = {
  code: string;
  title: string;
  /** Flat rupees off, or a percentage with a cap. */
  off: { flat: number } | { percent: number; upTo: number };
  minBase?: number;
  weekendMorningOnly?: boolean;
  categories?: string[];
  /** When it stops working. "today" means 11:59 PM IST on the day you look. */
  endsAt: string | "today";
};

export const COUPONS: Coupon[] = [
  { code: "SAVE100", title: "₹100 off bookings above ₹999", off: { flat: 100 }, minBase: 999, endsAt: "today" },
  { code: "PLAY200", title: "₹200 off bookings above ₹900", off: { flat: 200 }, minBase: 900, endsAt: "2026-12-31T23:59:00+05:30" },
  {
    code: "WEEKEND25",
    title: "25% off weekend mornings",
    off: { percent: 25, upTo: 300 },
    weekendMorningOnly: true,
    endsAt: "2026-12-28T23:59:00+05:30",
  },
  {
    code: "FORGE15",
    title: "15% off gym sessions",
    off: { percent: 15, upTo: 150 },
    categories: ["gym"],
    endsAt: "2027-01-15T23:59:00+05:30",
  },
];

const IST = "Asia/Kolkata";
// Made once and kept: making a formatter is slow, and the countdowns on Home use these as they tick.
const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: IST });
const dateFormat = new Intl.DateTimeFormat("en-IN", { timeZone: IST, day: "numeric", month: "short" });
const timeFormat = new Intl.DateTimeFormat("en-US", { timeZone: IST, hour: "numeric", minute: "2-digit", hour12: true });
const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "2-digit", hour12: false });
const weekdayFormat = new Intl.DateTimeFormat("en-IN", { timeZone: IST, weekday: "short" });
const weekdayUsFormat = new Intl.DateTimeFormat("en-US", { timeZone: IST, weekday: "short" });
const istDay = (d: Date) => dayFormat.format(d);

export function couponEnd(c: Coupon, now = new Date()): Date {
  return c.endsAt === "today" ? new Date(`${istDay(now)}T23:59:00+05:30`) : new Date(c.endsAt);
}

/** "Ends tonight at 11:59 PM", "Ends tomorrow at 11:59 PM", "Ends Sat at 11:59 PM", "Ends 15 Jan". */
export function endsLabel(end: Date, now = new Date()): string {
  if (end.getTime() <= now.getTime()) {
    return `Ended ${dateFormat.format(end)}`;
  }
  const time = timeFormat.format(end);
  const days = Math.round(
    (new Date(`${istDay(end)}T00:00:00+05:30`).getTime() - new Date(`${istDay(now)}T00:00:00+05:30`).getTime()) / 86_400_000,
  );
  const hourIst = Number(hourFormat.format(end));
  if (days === 0) return `Ends ${hourIst >= 18 ? "tonight" : "today"} at ${time}`;
  if (days === 1) return `Ends tomorrow at ${time}`;
  if (days < 7) {
    const wd = weekdayFormat.format(end);
    return `Ends ${wd} at ${time}`;
  }
  return `Ends ${dateFormat.format(end)}`;
}

export type CouponContext = {
  baseAmount: number;
  startAt: Date;
  categorySlug: string;
  now?: Date;
};

export type CouponResult =
  | { ok: true; discount: number }
  | {
      ok: false;
      /** What's missing, said plainly. */
      reason: string;
      /** How to make it work. */
      fix: string;
      /** For "spend ₹X more" coupons: progress towards the minimum. */
      progress?: { have: number; need: number };
    };

function isWeekendMorning(d: Date) {
  const wd = weekdayUsFormat.format(d);
  const h = Number(hourFormat.format(d));
  return (wd === "Sat" || wd === "Sun") && h >= 6 && h < 10;
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

export function evaluateCoupon(c: Coupon, ctx: CouponContext): CouponResult {
  const now = ctx.now ?? new Date();
  if (couponEnd(c, now) <= now) {
    return { ok: false, reason: "This offer has ended.", fix: "Pick another offer from the list." };
  }
  if (c.categories && !c.categories.includes(ctx.categorySlug)) {
    return {
      ok: false,
      reason: `Only works on ${c.categories.join(", ")} bookings.`,
      fix: "Use it when you book a gym, or pick another offer here.",
    };
  }
  if (c.weekendMorningOnly && !isWeekendMorning(ctx.startAt)) {
    return {
      ok: false,
      reason: "Only works on Saturday or Sunday slots between 6 and 10 AM.",
      fix: "Change the date to a weekend and pick a morning slot.",
    };
  }
  if (c.minBase && ctx.baseAmount < c.minBase) {
    return {
      ok: false,
      reason: `Needs a booking above ${inr(c.minBase)}. Yours is ${inr(ctx.baseAmount)}.`,
      fix: `Add ${inr(c.minBase - ctx.baseAmount)} more: a longer slot, more players, or a peak or weekend time.`,
      progress: { have: ctx.baseAmount, need: c.minBase },
    };
  }
  const raw = "flat" in c.off ? c.off.flat : Math.min((ctx.baseAmount * c.off.percent) / 100, c.off.upTo);
  return { ok: true, discount: Math.min(Math.round(raw), ctx.baseAmount) };
}

export function findCoupon(code: string | null | undefined) {
  if (!code) return undefined;
  return COUPONS.find((c) => c.code === code.trim().toUpperCase());
}

/** The best coupon that works right now, to suggest first. */
export function bestCoupon(ctx: CouponContext) {
  let best: { coupon: Coupon; discount: number } | null = null;
  for (const c of COUPONS) {
    const r = evaluateCoupon(c, ctx);
    if (r.ok && (!best || r.discount > best.discount)) best = { coupon: c, discount: r.discount };
  }
  return best;
}
