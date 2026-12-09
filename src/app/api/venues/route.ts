import { NextRequest, NextResponse } from "next/server";
import { venueSearchSchema, createVenueSchema } from "@/lib/validations";
import { searchVenues } from "@/services/venue.service";
import { getAuthenticatedUser, hasRole } from "@/services/auth.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = venueSearchSchema.safeParse(Object.fromEntries(searchParams.entries()));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { venues, source } = await searchVenues(parsed.data);
  return NextResponse.json({
    venues,
    count: venues.length,
    source,
  });
}

export async function POST(request: NextRequest) {
  const authUser = await getAuthenticatedUser();
  if (!authUser || (!hasRole(authUser, "OWNER") && !hasRole(authUser, "ADMIN"))) {
    return NextResponse.json(
      {
        error:
          "Authentication as an OWNER is required to submit a venue. Sign in or configure Supabase in .env.local.",
      },
      { status: 401 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured in .env.local." },
      { status: 503 }
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  let rawBody: Record<string, unknown>;
  if (contentType.includes("application/json")) {
    rawBody = await request.json();
  } else {
    const form = await request.formData();
    rawBody = {
      ...Object.fromEntries(form.entries()),
      latitude: Number(form.get("latitude")),
      longitude: Number(form.get("longitude")),
    };
  }

  const parsed = createVenueSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase client unavailable" }, { status: 500 });
  }

  const [{ data: owner }, { data: category }] = await Promise.all([
    supabase
      .from("owners")
      .select("id")
      .eq("user_id", authUser.userId)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("categories")
      .select("id")
      .eq("slug", parsed.data.categorySlug)
      .maybeSingle(),
  ]);

  if (!owner) {
    return NextResponse.json(
      { error: "Owner profile not found for this account." },
      { status: 403 }
    );
  }
  if (!category) {
    return NextResponse.json({ error: "Invalid category slug." }, { status: 400 });
  }

  const slug = `${parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${Date.now().toString(36)}`;

  const { data: venue, error } = await supabase
    .from("venues")
    .insert({
      owner_id: owner.id,
      category_id: category.id,
      slug,
      name: parsed.data.name,
      description: parsed.data.description,
      address_line: parsed.data.addressLine,
      city: parsed.data.city,
      locality: parsed.data.locality,
      postal_code: parsed.data.postalCode,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      contact_phone: parsed.data.contactPhone,
      contact_email: parsed.data.contactEmail,
      booking_mode: parsed.data.bookingMode,
      approval_status: "SUBMITTED",
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ venue }, { status: 201 });
}
