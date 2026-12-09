import { NextRequest, NextResponse } from "next/server";
import { createBookingSchema } from "@/lib/validations";
import { getAuthenticatedUser } from "@/services/auth.service";
import { createBookingHold, getCustomerBookings } from "@/services/booking.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET() {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const bookings = await getCustomerBookings(authUser.userId);
  return NextResponse.json({ bookings });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Live bookings require Supabase PostgreSQL connection. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local (never fake-confirming bookings without DB lock).",
      },
      { status: 503 }
    );
  }

  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { error: "Please sign in to reserve a slot." },
      { status: 401 }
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
    const booking = await createBookingHold({
      customerId: authUser.userId,
      ...parsed.data,
    });
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Slot reservation failed";
    return NextResponse.json({ error: message }, { status: 409 });
  }
}
