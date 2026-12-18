import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getExtendedProfileSettings } from "@/services/social.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateProfileSchema } from "@/lib/validations";

export async function GET() {
  const authUser = await getAuthenticatedUser();
  const settings = await getExtendedProfileSettings(
    authUser?.userId,
    authUser?.fullName
  );
  return NextResponse.json({
    authenticated: Boolean(authUser),
    user: authUser,
    settings,
  });
}

export async function PATCH(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
      { status: 400 }
    );
  }

  const authUser = await getAuthenticatedUser();
  if (isSupabaseConfigured()) {
    if (!authUser) {
      return NextResponse.json(
        { error: "Authentication required to save profile settings" },
        { status: 401 }
      );
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }

    const updatePayload: Record<string, unknown> = {
      username: parsed.data.username,
      bio: parsed.data.bio,
      location: parsed.data.location,
      favorite_sports: parsed.data.favoriteSports,
      preferred_locations: parsed.data.preferredLocations,
    };
    if (parsed.data.fullName) {
      updatePayload.full_name = parsed.data.fullName;
    }
    if (parsed.data.notificationSettings) {
      updatePayload.notification_settings = parsed.data.notificationSettings;
    }
    if (parsed.data.privacySettings) {
      updatePayload.privacy_settings = parsed.data.privacySettings;
    }

    const { error } = await supabase
      .from("users")
      .update(updatePayload)
      .eq("id", authUser.userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, persisted: true, data: parsed.data });
  }

  return NextResponse.json({ ok: true, persisted: false, data: parsed.data });
}
