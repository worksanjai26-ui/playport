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
      { error: "This email is reserved for platform administration. Please sign in directly." },
      { status: 403 }
    );
  }

  const redirectTo = accountType === "OWNER" ? "/owner/dashboard" : "/";

  const businessName =
    accountType === "OWNER" && typeof body.businessName === "string"
      ? body.businessName.trim()
      : undefined;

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
        },
      },
    });

    if (error) {
      return NextResponse.json(
        { error: friendlyAuthError(error.message) },
        { status: 400 }
      );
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
