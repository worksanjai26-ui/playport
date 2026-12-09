import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface PaymentIntentInput {
  bookingId: string;
  amount: number;
  currency?: string;
}

export interface PaymentVerificationResult {
  bookingId: string;
  bookingStatus: string;
  paymentStatus: string;
  isTestTransaction: boolean;
}

/**
 * Payment service abstraction designed so a live gateway (e.g. Razorpay) can replace
 * the simulated prototype implementation without changing callers.
 */
export async function processSimulatedBookingPayment(
  bookingId: string,
  customerId: string,
  simulateSuccess: boolean
): Promise<PaymentVerificationResult> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Supabase database is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to process real bookings."
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Unable to initialize Supabase server client.");
  }

  const { data, error } = await supabase.rpc("confirm_test_booking_payment", {
    p_booking_id: bookingId,
    p_customer_id: customerId,
    p_simulate_success: simulateSuccess,
  });

  if (error) {
    throw new Error(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;
  return {
    bookingId: row.booking_id,
    bookingStatus: row.booking_status,
    paymentStatus: row.payment_status,
    isTestTransaction: true,
  };
}
