import { NextRequest, NextResponse } from "next/server";
import { confirmTestPaymentSchema } from "@/lib/validations";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";
import { processSimulatedBookingPayment } from "@/services/payment.service";

export async function POST(request: NextRequest) {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if (
    hasRole(authUser, "OWNER") &&
    !hasRole(authUser, "CUSTOMER") &&
    !hasRole(authUser, "ADMIN")
  ) {
    return NextResponse.json(
      { error: "Arena Owner accounts cannot submit booking payments." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = confirmTestPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payment request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await processSimulatedBookingPayment(
      parsed.data.bookingId,
      parsed.data.simulateSuccess
    );
    return NextResponse.json({
      payment: result,
      notice: "SIMULATED_TEST_TRANSACTION",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment verification error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
