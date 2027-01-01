import { NextRequest, NextResponse } from "next/server";
import { createBookingSchema } from "@/lib/validations";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";
import { createBookingHold, getCustomerBookings } from "@/services/booking.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getReferralBonuses } from "@/services/referral.service";
import { evaluateCoupon, findCoupon } from "@/lib/coupons";
import { bookingFees, COUNTED_STATUSES } from "@/lib/fees";
import { buildWallet, coinsUsable } from "@/lib/wallet";

const PRICE_PROBLEM = "We couldn't work out the price just now. No money was taken. Try again in a minute.";

/** How many bookings the player already made, counted here so the browser can't claim to be new. */
async function countPastBookings(customerId: string) {
  const { count, error } =
    (await createAdminSupabaseClient()
      ?.from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .in("status", COUNTED_STATUSES)) ?? { count: null, error: true };
  if (error || count === null) throw new Error(PRICE_PROBLEM);
  return count;
}

/** Puts PlayPort's fees (lib/fees.ts) on the held booking, in place of the older ones the database adds. */
async function applyFees(
  booking: { booking_id: string; base_amount: number | string; fees_amount: number | string; total_amount: number | string },
  pastBookings: number,
) {
  const admin = createAdminSupabaseClient();
  const base = Number(booking.base_amount);
  const fees = bookingFees(base, pastBookings);
  const total = Math.round((base + fees.total) * 100) / 100;
  const { data: saved } = (await admin?.from("bookings").select("price_breakdown").eq("id", booking.booking_id).maybeSingle()) ?? { data: null };
  const { data: changed, error } =
    (await admin
      ?.from("bookings")
      .update({
        fees_amount: fees.total,
        total_amount: total,
        price_breakdown: { ...(saved?.price_breakdown ?? {}), convenience_fee: fees.convenience, platform_fee: fees.platform, gst_on_fee: 0 },
      })
      .eq("id", booking.booking_id)
      .eq("status", "PENDING_PAYMENT")
      .select("id")) ?? { data: null, error: true };
  if (error || !changed?.length) throw new Error(PRICE_PROBLEM);
  booking.fees_amount = fees.total;
  booking.total_amount = total;
}

/**
 * Re-checks the coupon on the server against the price the database just set,
 * then lowers the held booking's total. The payment charges that total.
 * Returns what was saved, or why nothing was.
 */
async function applyCoupon(
  booking: { booking_id: string; base_amount: number | string; fees_amount: number | string; total_amount: number | string },
  code: string,
  venueId: string,
  startAt: string,
) {
  const coupon = findCoupon(code);
  if (!coupon) return { applied: false as const, reason: `${code.toUpperCase()} isn't a PlayPort code.` };
  const admin = createAdminSupabaseClient();
  if (!admin) return { applied: false as const, reason: "Offers can't be applied right now." };

  const { data: venue } = await admin.from("venues").select("categories(slug)").eq("id", venueId).maybeSingle();
  const cat = (venue as { categories?: { slug?: string } | { slug?: string }[] } | null)?.categories;
  const categorySlug = (Array.isArray(cat) ? cat[0]?.slug : cat?.slug) ?? "";

  const base = Number(booking.base_amount);
  const result = evaluateCoupon(coupon, { baseAmount: base, startAt: new Date(startAt), categorySlug });
  if (!result.ok) return { applied: false as const, reason: result.reason };

  // From base + fees, not the current total, so a retried request never discounts twice.
  const total = Math.max(0, Math.round((base + Number(booking.fees_amount) - result.discount) * 100) / 100);
  const { error } = await admin
    .from("bookings")
    .update({ discount_amount: result.discount, total_amount: total })
    .eq("id", booking.booking_id)
    .eq("status", "PENDING_PAYMENT");
  if (error) return { applied: false as const, reason: "The offer couldn't be added to this booking." };
  return { applied: true as const, code: coupon.code, discount: result.discount, total };
}

/**
 * Pays part of the held booking with the player's coins. The balance is worked
 * out here from their own bookings (never trusted from the browser) and capped
 * at half the booking. Returns how many coins were used, or why none were.
 */
async function applyCoins(bookingId: string, customerId: string, total: number) {
  const admin = createAdminSupabaseClient();
  if (!admin) return { applied: false as const, reason: "Coins can't be used right now." };
  const { data, error } = await admin
    .from("bookings")
    .select("id, status, total_amount, coins_used, created_at, booking_items(start_at, end_at)")
    .eq("customer_id", customerId)
    .neq("id", bookingId);
  if (error) {
    return {
      applied: false as const,
      reason: error.code === "42703" ? "Paying with coins isn't switched on yet." : "Your coins couldn't be checked.",
    };
  }
  const { balance } = buildWallet(data ?? [], new Date(), await getReferralBonuses(customerId));
  const coins = coinsUsable(balance, total);
  if (coins <= 0) return { applied: false as const, reason: "You have no coins to use yet." };
  const newTotal = Math.round((total - coins) * 100) / 100;
  const { error: upErr } = await admin
    .from("bookings")
    .update({ coins_used: coins, total_amount: newTotal })
    .eq("id", bookingId)
    .eq("status", "PENDING_PAYMENT");
  if (upErr) {
    return {
      applied: false as const,
      reason: upErr.code === "42703" ? "Paying with coins isn't switched on yet." : "Coins couldn't be added to this booking.",
    };
  }
  return { applied: true as const, coins, total: newTotal };
}

export async function GET() {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const bookings = await getCustomerBookings(authUser.userId);
  return NextResponse.json({ bookings });
}

export async function POST(request: NextRequest) {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { error: "Please sign in as a User to reserve a slot." },
      { status: 401 }
    );
  }

  if (
    hasRole(authUser, "OWNER") &&
    !hasRole(authUser, "CUSTOMER") &&
    !hasRole(authUser, "ADMIN")
  ) {
    return NextResponse.json(
      {
        error:
          "Arena Owner accounts cannot place player bookings. Sign in with a User account to book.",
      },
      { status: 403 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Live bookings require Supabase PostgreSQL connection. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (never fake-confirming bookings without DB lock).",
      },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid booking payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    // Counted before the slot is held, so a problem here doesn't keep the slot from anyone.
    const pastBookings = await countPastBookings(authUser.userId);
    const booking = await createBookingHold(parsed.data);
    await applyFees(booking, pastBookings);
    const coupon = parsed.data.couponCode
      ? await applyCoupon(booking, parsed.data.couponCode, parsed.data.venueId, parsed.data.startAt)
      : null;
    if (coupon?.applied) booking.total_amount = coupon.total;
    const coins = parsed.data.useCoins
      ? await applyCoins(booking.booking_id, authUser.userId, Number(booking.total_amount))
      : null;
    if (coins?.applied) booking.total_amount = coins.total;
    return NextResponse.json({ booking, coupon, coins }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Slot reservation failed";
    console.error("Booking refused:", message);
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
