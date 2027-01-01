import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getExtendedProfileSettings } from "@/services/social.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { profilePhotoSchema, updateProfileSchema } from "@/lib/validations";
import { updateLocalPortalProfileAsync } from "@/lib/portal-auth";
import { checkUsername } from "@/services/username.service";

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

async function savePhoto(body: unknown) {
  const parsed = profilePhotoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Use a JPG, PNG or WebP photo." }, { status: 400 });
  }
  const authUser = await getAuthenticatedUser();
  if (!authUser) return NextResponse.json({ error: "Sign in again to change your photo." }, { status: 401 });
  const avatarUrl = parsed.data.avatarUrl || null;

  if (!isSupabaseConfigured()) {
    const saved = await updateLocalPortalProfileAsync(authUser.userId, { avatarUrl });
    return saved.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: saved.error }, { status: 409 });
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Photos can't be saved right now. Try again in a few minutes." }, { status: 503 });
  const { data, error } = await supabase.from("users").update({ avatar_url: avatarUrl }).eq("id", authUser.userId).select("id");
  if (error || !data?.length) {
    console.error("Profile photo not saved:", error?.message ?? "no account row");
    return NextResponse.json({ error: "Your photo couldn't be saved. Sign in again, then retry." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Just the photo: nothing else about the profile is checked or changed.
  if (Object.keys(body ?? {}).join() === "avatarUrl") return savePhoto(body);

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
      { status: 400 }
    );
  }

  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { error: "Authentication required to save profile settings" },
      { status: 401 }
    );
  }

  // Usernames are unique: refuse one someone else already has.
  const check = await checkUsername(parsed.data.username, authUser.userId);
  if (!check.available) {
    return NextResponse.json({ error: check.reason, field: "username" }, { status: 409 });
  }

  if (isSupabaseConfigured()) {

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
    if (parsed.data.avatarUrl !== undefined) {
      updatePayload.avatar_url = parsed.data.avatarUrl || null;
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
      // 23505: the database's unique rule caught a username taken a moment ago.
      const message = error.code === "23505" ? `@${parsed.data.username} is already taken. Try another.` : error.message;
      return NextResponse.json({ error: message }, { status: error.code === "23505" ? 409 : 400 });
    }

    return NextResponse.json({ ok: true, persisted: true, data: parsed.data });
  }

  // Before Supabase is connected: save to the local account so details stick.
  const saved = await updateLocalPortalProfileAsync(authUser.userId, {
    fullName: parsed.data.fullName,
    username: parsed.data.username,
    favoriteSports: parsed.data.favoriteSports,
    bio: parsed.data.bio,
    location: parsed.data.location,
    avatarUrl: parsed.data.avatarUrl === undefined ? undefined : parsed.data.avatarUrl || null,
  });
  if (!saved.ok) {
    return NextResponse.json({ error: saved.error }, { status: 409 });
  }
  return NextResponse.json({ ok: true, persisted: true, data: parsed.data });
}
