import { cache } from "react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type ApprovalStatus = "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED" | "SUSPENDED";

export interface OwnerVenue {
  id: string;
  name: string;
  city: string;
  locality: string;
  approval_status: ApprovalStatus;
  rejection_reason: string | null;
  created_at: string;
  description: string;
  address_line: string;
  postal_code: string | null;
  latitude: number;
  longitude: number;
  contact_phone: string | null;
  contact_email: string | null;
  category_slug: string;
}

export interface OwnerBooking {
  id: string;
  booking_reference: string;
  status: string;
  total_amount: number;
  owner_earnings_amount: number;
  platform_commission_amount: number;
  venue_name: string;
  start_at: string | null;
}

export interface OwnerOverview {
  venues: OwnerVenue[];
  bookings: OwnerBooking[];
}

const EMPTY: OwnerOverview = { venues: [], bookings: [] };

/** The signed-in owner's own venues and their bookings. RLS limits rows to this owner. Read once per page load. */
export const getOwnerOverview = cache(async (userId: string): Promise<OwnerOverview> => {
  if (!isSupabaseConfigured()) return EMPTY;
  const supabase = await createServerSupabaseClient();
  if (!supabase) return EMPTY;

  const { data: owner } = await supabase.from("owners").select("id").eq("user_id", userId).maybeSingle();
  if (!owner) return EMPTY;

  const { data: venues } = await supabase
    .from("venues")
    .select(
      "id, name, city, locality, approval_status, rejection_reason, created_at, description, address_line, postal_code, latitude, longitude, contact_phone, contact_email, categories(slug)"
    )
    .eq("owner_id", owner.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  const list: OwnerVenue[] = ((venues ?? []) as Array<Record<string, unknown>>).map((v) => {
    const cat = v.categories as { slug?: string } | Array<{ slug?: string }> | null;
    const slug = Array.isArray(cat) ? cat[0]?.slug : cat?.slug;
    return { ...(v as unknown as OwnerVenue), category_slug: slug ?? "other" };
  });
  if (list.length === 0) return { venues: [], bookings: [] };

  const { data: rows } = await supabase
    .from("bookings")
    .select(
      "id, booking_reference, status, total_amount, owner_earnings_amount, platform_commission_amount, venue_id, booking_items(start_at)"
    )
    .in(
      "venue_id",
      list.map((v) => v.id)
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const names = new Map(list.map((v) => [v.id, v.name]));
  const bookings: OwnerBooking[] = (rows ?? []).map((b) => {
    const items = (b.booking_items ?? []) as Array<{ start_at: string }>;
    return {
      id: b.id,
      booking_reference: b.booking_reference,
      status: b.status,
      total_amount: Number(b.total_amount),
      owner_earnings_amount: Number(b.owner_earnings_amount),
      platform_commission_amount: Number(b.platform_commission_amount),
      venue_name: names.get(b.venue_id) ?? "Your venue",
      start_at: items.map((i) => i.start_at).sort()[0] ?? null,
    };
  });
  return { venues: list, bookings };
});

export interface DayHours {
  day_of_week: number;
  open_time: string;
  close_time: string;
  break_start_time: string | null;
  break_end_time: string | null;
  is_closed: boolean;
}

export interface OwnerCourt {
  id: string;
  name: string;
  resource_type: string;
  rule: {
    id: string;
    pricing_model: string;
    base_price: number;
    peak_hour_price: number | null;
    weekend_price: number | null;
    peak_start_time: string | null;
    peak_end_time: string | null;
  } | null;
}

export interface OwnerBlock {
  id: string;
  block_type: string;
  reason: string | null;
  start_at: string;
  end_at: string;
}

export interface OwnerPhoto {
  id: string;
  public_url: string;
  is_primary: boolean;
}

export interface OwnerVenueDetails {
  venue: OwnerVenue;
  courts: OwnerCourt[];
  hours: DayHours[];
  blocks: OwnerBlock[];
  photos: OwnerPhoto[];
}

/** Everything the owner can change about each venue. RLS keeps it to their own venues. */
export async function getOwnerVenueDetails(userId: string): Promise<OwnerVenueDetails[]> {
  const { venues } = await getOwnerOverview(userId);
  if (venues.length === 0) return [];
  const supabase = await createServerSupabaseClient();
  const empty = venues.map((venue) => ({ venue, courts: [], hours: [], blocks: [], photos: [] }));
  if (!supabase) return empty;
  const ids = venues.map((v) => v.id);
  const [res, rules, hours, blocks, photos] = await Promise.all([
    supabase.from("venue_resources").select("id, venue_id, name, resource_type").in("venue_id", ids).is("deleted_at", null).eq("is_active", true).order("created_at"),
    supabase
      .from("pricing_rules")
      .select("id, venue_id, resource_id, pricing_model, base_price, peak_hour_price, weekend_price, peak_start_time, peak_end_time")
      .in("venue_id", ids)
      .eq("is_active", true),
    supabase.from("operating_hours").select("venue_id, day_of_week, open_time, close_time, break_start_time, break_end_time, is_closed").in("venue_id", ids),
    supabase
      .from("availability_blocks")
      .select("id, venue_id, block_type, reason, start_at, end_at")
      .in("venue_id", ids)
      .gte("end_at", new Date().toISOString())
      .order("start_at"),
    supabase.from("venue_images").select("id, venue_id, public_url, is_primary, display_order").in("venue_id", ids).order("display_order"),
  ]);
  type R = Record<string, unknown> & { venue_id: string };
  const of = <T,>(rows: unknown[] | null, id: string) => ((rows ?? []) as R[]).filter((r) => r.venue_id === id) as unknown as T[];
  return venues.map((venue) => ({
    venue,
    courts: of<{ id: string; name: string; resource_type: string }>(res.data, venue.id).map((c) => {
      const rule = of<OwnerCourt["rule"] & { resource_id: string | null }>(rules.data, venue.id).find((r) => r!.resource_id === c.id) ?? null;
      return {
        id: c.id,
        name: c.name,
        resource_type: c.resource_type,
        rule: rule && {
          id: rule.id,
          pricing_model: rule.pricing_model,
          base_price: Number(rule.base_price),
          peak_hour_price: rule.peak_hour_price === null ? null : Number(rule.peak_hour_price),
          weekend_price: rule.weekend_price === null ? null : Number(rule.weekend_price),
          peak_start_time: rule.peak_start_time,
          peak_end_time: rule.peak_end_time,
        },
      };
    }),
    hours: of<DayHours>(hours.data, venue.id).sort((a, b) => a.day_of_week - b.day_of_week),
    blocks: of<OwnerBlock>(blocks.data, venue.id),
    photos: of<OwnerPhoto>(photos.data, venue.id),
  }));
}
