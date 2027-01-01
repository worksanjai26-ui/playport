import { statusNow } from "@/lib/played";
import { sampleBookings } from "@/lib/sample-bookings";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface CreateHoldInput {
  venueId: string;
  resourceId: string;
  pricingRuleId: string;
  startAt: string;
  endAt: string;
  participantCount: number;
  idempotencyKey: string;
}

export async function createBookingHold(input: CreateHoldInput) {
  if (!isSupabaseConfigured()) {
    throw new Error(
      "Database connection required for live booking confirmation. Configure Supabase in .env.local first."
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase client unavailable.");
  }

  const holdMinutes = Number(process.env.BOOKING_HOLD_MINUTES ?? 10);

  const { data, error } = await supabase.rpc("create_booking_with_hold", {
    p_venue_id: input.venueId,
    p_resource_id: input.resourceId,
    p_pricing_rule_id: input.pricingRuleId,
    p_start_at: input.startAt,
    p_end_at: input.endAt,
    p_participant_count: input.participantCount,
    p_idempotency_key: input.idempotencyKey,
    p_hold_minutes: holdMinutes,
  });

  if (error) {
    throw new Error(error.message);
  }

  return Array.isArray(data) ? data[0] : data;
}

/** The player's bookings, newest first. Games that are over come back as COMPLETED. */
export async function getCustomerBookings(customerId: string) {
  if (!isSupabaseConfigured()) {
    return sampleBookings();
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("bookings")
    .select(
      `
      *,
      venues(name, slug, locality, city, categories(slug)),
      booking_items(*, venue_resources(name, capacity)),
      reviews(id),
      payments(status, is_test_transaction, provider)
    `
    )
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });

  if (error) return [];
  return (data ?? []).map((b) => ({ ...b, status: statusNow(b) }));
}
