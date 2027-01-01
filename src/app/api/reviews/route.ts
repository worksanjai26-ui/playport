import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/services/auth.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { statusNow } from "@/lib/played";

const reviewSchema = z.object({
  bookingId: z.string().min(1),
  venueId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
  photoUrl: z.string().max(1000).optional(),
  anonymous: z.boolean().default(false),
});

/** Saves a 1–5 star rating for one of the player's own completed bookings. */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid rating" }, { status: 400 });
  }

  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json({ error: "Log in to rate a game" }, { status: 401 });
  }

  const { bookingId, rating, comment, photoUrl, anonymous } = parsed.data;
  // Sample bookings (demo accounts) have nothing to save to.
  if (!isSupabaseConfigured() || bookingId.startsWith("demo-")) {
    return NextResponse.json({ saved: false, demo: true });
  }

  const supabase = await createServerSupabaseClient();
  const admin = createAdminSupabaseClient();
  if (!supabase || !admin) {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }

  // The database rule for ratings wants a COMPLETED booking, but paid bookings stay
  // CONFIRMED after the game. So check here that it is theirs and over, then save as admin.
  const { data: booking } = await supabase
    .from("bookings")
    .select("status, venue_id, booking_items(start_at, end_at)")
    .eq("id", bookingId)
    .eq("customer_id", authUser.userId)
    .maybeSingle();
  if (!booking || statusNow(booking) !== "COMPLETED") {
    return NextResponse.json({ error: "You can rate a game after you've played it" }, { status: 403 });
  }

  const row = {
    booking_id: bookingId,
    venue_id: booking.venue_id,
    customer_id: authUser.userId,
    rating,
    comment: comment || null,
  };
  let { error } = await admin.from("reviews").insert({ ...row, photo_url: photoUrl ?? null, is_anonymous: anonymous });
  let extrasSaved = true;
  // 42703: migration 0007 (photo + anonymous columns) not run yet. Save the rating anyway.
  if (error?.code === "42703") {
    extrasSaved = false;
    ({ error } = await admin.from("reviews").insert(row));
  }
  // 23505: this booking already has a rating, which is fine.
  if (error && error.code !== "23505") {
    return NextResponse.json({ error: "Could not save your rating" }, { status: 400 });
  }
  return NextResponse.json({ saved: true, extrasSaved });
}
