import { bookingFees } from "@/lib/fees";
import type { PriceBreakdown, PricingRule } from "@/types";

export interface PricingCalculationInput {
  rule: PricingRule;
  startAt: Date;
  endAt: Date;
  participantCount?: number;
  commissionPercent?: number;
  /** How many bookings the player has already made: the first few have no convenience fee. */
  pastBookings?: number;
  discountAmount?: number;
}

export function calculateBookingPrice(input: PricingCalculationInput): PriceBreakdown {
  const {
    rule,
    startAt,
    endAt,
    participantCount = 1,
    commissionPercent = 10,
    pastBookings = 0,
    discountAmount = 0,
  } = input;

  // Convert start time to Asia/Kolkata for weekend/peak checks
  const istString = startAt.toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
  const istDate = new Date(istString);
  const dow = istDate.getDay();
  const isWeekend = dow === 0 || dow === 6;

  const hh = String(istDate.getHours()).padStart(2, "0");
  const mm = String(istDate.getMinutes()).padStart(2, "0");
  const timeStr = `${hh}:${mm}`;

  // The database writes times as "18:00:00", so only hours and minutes are compared.
  const isPeak = Boolean(
    rule.peak_hour_price !== null &&
      rule.peak_start_time &&
      rule.peak_end_time &&
      timeStr >= rule.peak_start_time.slice(0, 5) &&
      timeStr < rule.peak_end_time.slice(0, 5)
  );

  let unitPrice = rule.base_price;
  if (isWeekend && rule.weekend_price !== null) {
    unitPrice = rule.weekend_price;
  } else if (isPeak && rule.peak_hour_price !== null) {
    unitPrice = rule.peak_hour_price;
  } else if (!isPeak && !isWeekend && rule.off_peak_price !== null) {
    unitPrice = rule.off_peak_price;
  }

  const durationHours = Math.max(
    (endAt.getTime() - startAt.getTime()) / (1000 * 60 * 60),
    1
  );

  let quantity = 1;
  let baseAmount = unitPrice;

  if (rule.pricing_model === "HOURLY" || rule.pricing_model === "COURT_HOURLY") {
    quantity = durationHours;
    baseAmount = Math.round(unitPrice * durationHours * 100) / 100;
  } else if (rule.pricing_model === "PER_PERSON") {
    quantity = Math.max(participantCount, 1);
    baseAmount = Math.round(unitPrice * quantity * 100) / 100;
  } else {
    quantity = 1;
    baseAmount = Math.round(unitPrice * 100) / 100;
  }

  const fees = bookingFees(baseAmount, pastBookings);
  const safeDiscount = Math.min(Math.max(discountAmount, 0), baseAmount);
  const totalAmount = Math.round((baseAmount + fees.total - safeDiscount) * 100) / 100;

  const platformCommissionAmount =
    Math.round(baseAmount * (commissionPercent / 100) * 100) / 100;
  const ownerEarningsAmount = Math.round((baseAmount - platformCommissionAmount) * 100) / 100;

  return {
    pricing_model: rule.pricing_model,
    unit_price: unitPrice,
    quantity,
    base_amount: baseAmount,
    convenience_fee: fees.convenience,
    platform_fee: fees.platform,
    fees_amount: fees.total,
    discount_amount: safeDiscount,
    total_amount: totalAmount,
    commission_percent: commissionPercent,
    platform_commission_amount: platformCommissionAmount,
    owner_earnings_amount: ownerEarningsAmount,
    is_peak: isPeak,
    is_weekend: isWeekend,
  };
}
