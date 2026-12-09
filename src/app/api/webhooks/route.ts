import { NextRequest, NextResponse } from "next/server";

/**
 * Payment webhook scaffold for future Razorpay / Stripe integration.
 * Simulated prototype payments verify directly inside PostgreSQL `confirm_test_booking_payment`.
 */
export async function POST(request: NextRequest) {
  const signature = request.headers.get("x-webhook-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing webhook signature header" },
      { status: 400 }
    );
  }

  return NextResponse.json({ received: true, mode: "scaffold" });
}
