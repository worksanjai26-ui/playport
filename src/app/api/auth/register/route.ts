import { NextResponse } from "next/server";
import { isAllowlistedAdminEmail } from "@/lib/admin-auth";
import { AUTH_NOT_CONFIGURED, friendlyAuthError } from "@/lib/auth-errors";
import {
  createSignedUserToken,
  registerLocalPortalAccountAsync,
  USER_COOKIE_NAME,
} from "@/lib/portal-auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { customerRegisterSchema, ownerRegisterSchema } from "@/lib/validations";
import { requireOtp } from "@/lib/otp";
import { CONTACT_TAKEN, isContactTaken } from "@/services/contact.service";
import { findInviter, redeemInvite } from "@/services/referral.service";
import { checkUsername } from "@/services/username.service";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const accountType = body.accountType === "OWNER" ? "OWNER" : "CUSTOMER";
  const schema = accountType === "CUSTOMER" ? customerRegisterSchema : ownerRegisterSchema;
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please review the form fields." },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();

  // Never allow public sign-up on reserved admin email addresses
  if (await isAllowlistedAdminEmail(normalizedEmail)) {
    return NextResponse.json(
      { error: "This email is reserved for platform administration. Please sign in directly.", field: "email" },
      { status: 403 }
    );
  }

  const redirectTo = accountType === "OWNER" ? "/owner/dashboard" : "/";

  // Players choose a unique @username and their sports when they sign up.
  const username = "username" in parsed.data ? parsed.data.username : undefined;
  const favoriteSports = "favoriteSports" in parsed.data ? parsed.data.favoriteSports : undefined;
  if (username) {
    const check = await checkUsername(username);
    if (!check.available) {
      return NextResponse.json({ error: check.reason, field: "username" }, { status: 409 });
    }
  }

  // One account per email and per mobile number.
  for (const field of ["email", "phone"] as const) {
    if (await isContactTaken(field, parsed.data[field])) {
      return NextResponse.json({ error: CONTACT_TAKEN[field], field }, { status: 409 });
    }
  }

  // A wrong invite code is worth fixing now: it can only be used once the account exists.
  const inviteCode = "inviteCode" in parsed.data ? parsed.data.inviteCode : undefined;
  if (inviteCode) {
    const found = await findInviter(inviteCode);
    if (!found.ok && found.wrongCode) return NextResponse.json({ error: found.error, field: "inviteCode" }, { status: 400 });
  }

  const businessName =
    accountType === "OWNER" && typeof body.businessName === "string"
      ? body.businessName.trim()
      : undefined;

  // Prove the email is theirs before any account exists for it.
  const challenge = await requireOtp(normalizedEmail, body.otp);
  if (challenge) return challenge;

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: AUTH_NOT_CONFIGURED }, { status: 503 });
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone,
          requested_role: accountType,
          business_name: businessName,
          username,
          favorite_sports: favoriteSports,
        },
      },
    });

    if (error) {
      return NextResponse.json(
        { error: friendlyAuthError(error.message) },
        { status: 400 }
      );
    }

    // For an email that's already confirmed, Supabase returns no error, just a user with no identities.
    if (data.user && !data.session && data.user.identities?.length === 0) {
      return NextResponse.json({ error: CONTACT_TAKEN.email, field: "email" }, { status: 409 });
    }

    // If this fails the account is still fine, and the code can be entered in Settings.
    if (inviteCode && data.user) {
      const used = await redeemInvite(data.user.id, inviteCode);
      if (!used.ok) console.error("Invite code not used at sign-up:", used.error);
    }

    return NextResponse.json({
      ok: true,
      requiresVerification: !data.session,
      redirectTo,
      accountType,
    });
  }

  // Prototype mode (Supabase not configured): store salted scrypt account (local + 5TB Drive if linked)
  const registered = await registerLocalPortalAccountAsync({
    email: normalizedEmail,
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    password: parsed.data.password,
    role: accountType,
    businessName,
    username,
    favoriteSports,
  });

  if (!registered.ok) {
    return NextResponse.json({ error: registered.error }, { status: 409 });
  }

  const res = NextResponse.json({
    ok: true,
    requiresVerification: false,
    redirectTo,
    accountType,
  });

  res.cookies.set(
    USER_COOKIE_NAME,
    createSignedUserToken({
      userId: registered.account.id,
      email: registered.account.email,
      fullName: registered.account.fullName,
      role: registered.account.role,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    }
  );

  return res;
}
