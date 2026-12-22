"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";
import { createVenueSchema } from "@/lib/validations";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const fail = (error: string): ActionResult => ({ ok: false, error });

/** Signed-in owner's database client. Row-level security limits every write to their own venues. */
async function ownerDb() {
  const user = await getAuthenticatedUser();
  if (!user || (!hasRole(user, "OWNER") && !hasRole(user, "ADMIN"))) return null;
  const db = await createServerSupabaseClient();
  return db ? { db, user } : null;
}

const NOT_SIGNED_IN = "Sign in again as the venue owner to save changes.";

function done(message?: string): ActionResult {
  revalidatePath("/owner", "layout");
  return { ok: true, message };
}

const time = z.string().regex(/^\d{2}:\d{2}$/, "Pick a time.");
const money = z.number({ message: "Enter a price." }).int("Use whole rupees.").min(0).max(100000);

// ---------- Courts and prices ----------

const courtSchema = z
  .object({
    venueId: z.string().uuid(),
    courtId: z.string().uuid().nullable(),
    ruleId: z.string().uuid().nullable(),
    name: z.string().trim().min(2, "Name the court, like Court 1.").max(60),
    model: z.enum(["HOURLY", "COURT_HOURLY", "DAILY_PASS", "WEEKLY_PASS", "MONTHLY_MEMBERSHIP", "PER_PERSON", "PER_SESSION", "PER_GAME"]),
    basePrice: money.min(1, "Enter a price above ₹0."),
    peakPrice: money.nullable(),
    weekendPrice: money.nullable(),
    peakStart: time.nullable(),
    peakEnd: time.nullable(),
  })
  .refine((c) => c.peakPrice === null || (c.peakStart && c.peakEnd && c.peakEnd > c.peakStart), {
    message: "Set when busy hours start and end.",
  });

export async function saveCourt(input: z.input<typeof courtSchema>): Promise<ActionResult> {
  const parsed = courtSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the details.");
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const c = parsed.data;

  let courtId = c.courtId;
  if (courtId) {
    const { error } = await ctx.db.from("venue_resources").update({ name: c.name }).eq("id", courtId).eq("venue_id", c.venueId);
    if (error) return fail("We couldn't save the court. Try again.");
  } else {
    const { data, error } = await ctx.db
      .from("venue_resources")
      .insert({ venue_id: c.venueId, name: c.name, resource_type: c.name, slot_duration_minutes: 60 })
      .select("id")
      .single();
    if (error || !data) return fail("We couldn't add the court. Try again.");
    courtId = data.id;
  }

  const rule = {
    venue_id: c.venueId,
    resource_id: courtId,
    name: `${c.name} price`,
    pricing_model: c.model,
    base_price: c.basePrice,
    peak_hour_price: c.peakPrice,
    weekend_price: c.weekendPrice,
    peak_start_time: c.peakPrice === null ? null : c.peakStart,
    peak_end_time: c.peakPrice === null ? null : c.peakEnd,
    is_active: true,
  };
  const { error } = c.ruleId
    ? await ctx.db.from("pricing_rules").update(rule).eq("id", c.ruleId).eq("venue_id", c.venueId)
    : await ctx.db.from("pricing_rules").insert(rule);
  if (error) return fail("The court is saved, but its price didn't save. Try again.");
  return done(`${c.name} saved.`);
}

export async function removeCourt(venueId: string, courtId: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(courtId).success) return fail("That court wasn't found.");
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  // Soft-remove so past bookings keep their court name.
  const { error } = await ctx.db
    .from("venue_resources")
    .update({ is_active: false, deleted_at: new Date().toISOString() })
    .eq("id", courtId)
    .eq("venue_id", venueId);
  if (error) return fail("We couldn't remove the court. Try again.");
  await ctx.db.from("pricing_rules").update({ is_active: false }).eq("resource_id", courtId);
  return done("Court removed. Its past bookings are kept.");
}

// ---------- Opening hours ----------

const daySchema = z
  .object({
    day: z.number().int().min(0).max(6),
    closed: z.boolean(),
    open: time,
    close: time,
    breakStart: time.nullable(),
    breakEnd: time.nullable(),
  })
  .refine((d) => d.closed || d.close > d.open, { message: "Closing time must be after opening time." })
  .refine(
    (d) => d.closed || d.breakStart === null || (d.breakEnd !== null && d.breakStart >= d.open && d.breakEnd <= d.close && d.breakEnd > d.breakStart),
    { message: "A break must start and end inside opening hours." }
  );

export async function saveHours(venueId: string, days: z.input<typeof daySchema>[]): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(venueId).success) return fail("That venue wasn't found.");
  const parsed = z.array(daySchema).length(7).safeParse(days);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the times.");
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const rows = parsed.data.map((d) => ({
    venue_id: venueId,
    day_of_week: d.day,
    is_closed: d.closed,
    open_time: d.open,
    close_time: d.close,
    break_start_time: d.closed ? null : d.breakStart,
    break_end_time: d.closed ? null : d.breakEnd,
  }));
  const { error } = await ctx.db.from("operating_hours").upsert(rows, { onConflict: "venue_id,day_of_week" });
  if (error) return fail("We couldn't save your hours. Try again.");
  return done("Opening hours saved.");
}

// ---------- Blocked times ----------

const blockSchema = z
  .object({
    venueId: z.string().uuid(),
    type: z.enum(["HOLIDAY", "MAINTENANCE", "MANUAL_BLOCK", "SPECIAL_CLOSURE"]),
    reason: z.string().trim().max(120).nullable(),
    start: z.string().datetime({ offset: true }),
    end: z.string().datetime({ offset: true }),
  })
  .refine((b) => new Date(b.end) > new Date(b.start), { message: "The end must be after the start." })
  .refine((b) => new Date(b.end) > new Date(), { message: "Pick a time that hasn't passed." });

export async function addBlock(input: z.input<typeof blockSchema>): Promise<ActionResult> {
  const parsed = blockSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the dates.");
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const b = parsed.data;
  const { error } = await ctx.db.from("availability_blocks").insert({
    venue_id: b.venueId,
    block_type: b.type,
    reason: b.reason,
    start_at: b.start,
    end_at: b.end,
    created_by: ctx.user.userId,
  });
  if (error) return fail("We couldn't block that time. Try again.");
  return done("Blocked. Players can't book that time.");
}

export async function removeBlock(venueId: string, blockId: string): Promise<ActionResult> {
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const { error } = await ctx.db.from("availability_blocks").delete().eq("id", blockId).eq("venue_id", venueId);
  if (error) return fail("We couldn't remove the block. Try again.");
  return done("Unblocked. Players can book that time again.");
}

// ---------- Venue photos ----------

const photoUrl = z
  .string()
  .trim()
  .refine(
    (u) => /^https:\/\//.test(u) || /^\/api\/storage\/file\/[\w%-]+$/.test(u) || /^data:image\/(jpeg|png|webp|gif);base64,/.test(u),
    "That photo didn't upload. Try again."
  );

export async function addPhoto(venueId: string, url: string): Promise<ActionResult> {
  const parsed = photoUrl.safeParse(url);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const { count } = await ctx.db.from("venue_images").select("id", { count: "exact", head: true }).eq("venue_id", venueId);
  if ((count ?? 0) >= 10) return fail("You can add up to 10 photos. Remove one first.");
  const { error } = await ctx.db.from("venue_images").insert({
    venue_id: venueId,
    storage_path: parsed.data.startsWith("data:") ? "inline" : parsed.data.split("?")[0],
    public_url: parsed.data,
    is_primary: (count ?? 0) === 0,
    display_order: count ?? 0,
  });
  if (error) return fail("We couldn't save the photo. Try again.");
  return done("Photo added.");
}

export async function removePhoto(venueId: string, photoId: string): Promise<ActionResult> {
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const { data } = await ctx.db.from("venue_images").select("is_primary").eq("id", photoId).eq("venue_id", venueId).maybeSingle();
  const { error } = await ctx.db.from("venue_images").delete().eq("id", photoId).eq("venue_id", venueId);
  if (error) return fail("We couldn't remove the photo. Try again.");
  if (data?.is_primary) {
    // The next photo becomes the cover.
    const { data: next } = await ctx.db.from("venue_images").select("id").eq("venue_id", venueId).order("display_order").limit(1).maybeSingle();
    if (next) await ctx.db.from("venue_images").update({ is_primary: true }).eq("id", next.id);
  }
  return done("Photo removed.");
}

export async function makeCover(venueId: string, photoId: string): Promise<ActionResult> {
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  await ctx.db.from("venue_images").update({ is_primary: false }).eq("venue_id", venueId);
  const { error } = await ctx.db.from("venue_images").update({ is_primary: true }).eq("id", photoId).eq("venue_id", venueId);
  if (error) return fail("We couldn't change the cover photo. Try again.");
  return done("Cover photo changed.");
}

// ---------- Fix and send again ----------

export async function resendVenue(venueId: string, input: z.input<typeof createVenueSchema>): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(venueId).success) return fail("That venue wasn't found.");
  const parsed = createVenueSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Fill in every field.");
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const v = parsed.data;
  const { data: category } = await ctx.db.from("categories").select("id").eq("slug", v.categorySlug).maybeSingle();
  if (!category) return fail("Pick a sport from the list.");
  const { data, error } = await ctx.db
    .from("venues")
    .update({
      name: v.name,
      category_id: category.id,
      description: v.description,
      address_line: v.addressLine,
      city: v.city,
      locality: v.locality,
      postal_code: v.postalCode,
      latitude: v.latitude,
      longitude: v.longitude,
      contact_phone: v.contactPhone,
      contact_email: v.contactEmail,
      approval_status: "SUBMITTED",
      rejection_reason: null,
    })
    .eq("id", venueId)
    .in("approval_status", ["REJECTED", "DRAFT"])
    .select("id");
  if (error) return fail("We couldn't send it again. Try again.");
  if (!data?.length) return fail("This venue isn't waiting for changes.");
  return done("Sent again. We'll check it soon.");
}

// ---------- Bookings that wait for the owner ----------

export async function decideBooking(bookingId: string, accept: boolean, reason?: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(bookingId).success) return fail("That booking wasn't found.");
  const ctx = await ownerDb();
  if (!ctx) return fail(NOT_SIGNED_IN);
  const { error } = await ctx.db.rpc("owner_decide_booking", {
    p_booking_id: bookingId,
    p_accept: accept,
    p_reason: reason?.trim().slice(0, 200) || null,
  });
  if (error) {
    if (/already/i.test(error.message)) return fail(`This booking was ${error.message.split("already ").pop()} already.`);
    if (/function|does not exist/i.test(error.message)) return fail("Accepting bookings isn't switched on yet. Run migration 0009 in Supabase.");
    return fail("We couldn't save your answer. Try again.");
  }
  return done(accept ? "Accepted. The booking is confirmed." : "Declined. The player is refunded in full.");
}
