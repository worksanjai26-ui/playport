/**
 * What PlayPort adds to the price of a slot. The booking screen and the server both use this,
 * so the price shown is the price charged.
 */

/** Of the slot's price, before any offer. */
export const PLATFORM_FEE_PERCENT = 5;
/** Per booking, in rupees. */
export const CONVENIENCE_FEE = 10;
/** New players don't pay the convenience fee on this many bookings. */
export const FREE_BOOKINGS = 3;

/** Bookings that went through. Cancelled, expired and unpaid ones don't use up a free one. */
export const COUNTED_STATUSES = ["PENDING_APPROVAL", "CONFIRMED", "COMPLETED"];

export const countBookings = (bookings: { status?: string | null }[]) =>
  bookings.filter((b) => COUNTED_STATUSES.includes(b.status ?? "")).length;

export function bookingFees(baseAmount: number, pastBookings: number) {
  const convenience = pastBookings < FREE_BOOKINGS ? 0 : CONVENIENCE_FEE;
  // Whole rupees, as prices are shown without paise.
  const platform = Math.round((baseAmount * PLATFORM_FEE_PERCENT) / 100);
  return { convenience, platform, total: convenience + platform };
}
