import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createSignedAdminToken,
  isAllowlistedAdminEmail,
  verifyLocalAdminPassword,
} from "@/lib/admin-auth";
import { AUTH_NOT_CONFIGURED, friendlyAuthError } from "@/lib/auth-errors";
import {
  authenticateLocalPortalAccountAsync,
  createSignedUserToken,
  USER_COOKIE_NAME,
} from "@/lib/portal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { otpEnabled, requireOtp } from "@/lib/otp";
import { loginSchema } from "@/lib/validations";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/config";

const portalLoginSchema = loginSchema.extend({
  portal: z.enum(["USER", "OWNER"]).default("USER"),
});

/** Checks the password without signing anyone in, so the code is only sent to someone who knows it. */
async function passwordIsRight(email: string, password: string, portal: "USER" | "OWNER") {
  if (portal === "OWNER" && (await isAllowlistedAdminEmail(email)) && verifyLocalAdminPassword(password)) {
    return true;
  }
  if (!isSupabaseConfigured()) {
    return (await authenticateLocalPortalAccountAsync(email, password, portal === "OWNER" ? "OWNER" : "USER")).ok;
  }
  const { url, anonKey } = getSupabasePublicConfig();
  const probe = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await probe.auth.signInWithPassword({ email, password });
  return !error;
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = portalLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your credentials." },
      { status: 400 }
    );
  }

  const { email, password, portal } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  // A wrong password skips this and gets the usual error below.
  if (otpEnabled() && (await passwordIsRight(normalizedEmail, password, portal))) {
    const challenge = await requireOtp(normalizedEmail, body.otp);
    if (challenge) return challenge;
  }

  // STRICT RULE: Admin access is ONLY evaluated when signing in via the Arena Owner portal.
  // Signing in via the User portal stays strictly a customer login.
  if (portal === "USER") {
    if (!isSupabaseConfigured()) {
      const localAuth = await authenticateLocalPortalAccountAsync(normalizedEmail, password, "USER");
      if (!localAuth.ok) {
        return NextResponse.json({ error: localAuth.error }, { status: localAuth.status });
      }

      const res = NextResponse.json({
        ok: true,
        redirectTo: "/",
        portal: "USER",
      });
      res.cookies.set(ADMIN_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      res.cookies.set(
        USER_COOKIE_NAME,
        createSignedUserToken({
          userId: localAuth.account.id,
          email: localAuth.account.email,
          fullName: localAuth.account.fullName,
          role: "CUSTOMER",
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

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: AUTH_NOT_CONFIGURED }, { status: 503 });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: friendlyAuthError(error?.message ?? "Invalid email or password.") },
        { status: 401 }
      );
    }

    const { data: roleRows } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);
    const roles = (roleRows ?? []).map((r) => r.role);

    if (roles.includes("OWNER") && !roles.includes("CUSTOMER")) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          error:
            "This account belongs to an Arena Owner. Switch to the Arena Owner tab to sign in.",
        },
        { status: 403 }
      );
    }

    const res = NextResponse.json({ ok: true, redirectTo: "/", portal: "USER" });
    res.cookies.set(ADMIN_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return res;
  }

  // portal === "OWNER"
  const allowlistedAdmin = await isAllowlistedAdminEmail(normalizedEmail);

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: AUTH_NOT_CONFIGURED }, { status: 503 });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (!error && data.user) {
      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);

      const roles = (roleRows ?? []).map((r) => r.role);
      const isAdmin = roles.includes("ADMIN") || allowlistedAdmin;

      if (isAdmin) {
        if (allowlistedAdmin && !roles.includes("ADMIN")) {
          const adminClient = createAdminSupabaseClient();
          await adminClient?.from("user_roles").upsert(
            { user_id: data.user.id, role: "ADMIN" },
            { onConflict: "user_id,role" }
          );
        }

        const res = NextResponse.json({
          ok: true,
          redirectTo: "/admin/dashboard",
          portal: "ADMIN",
        });
        res.cookies.set(ADMIN_COOKIE_NAME, createSignedAdminToken(normalizedEmail), {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 12 * 60 * 60,
        });
        return res;
      }

      if (!roles.includes("OWNER")) {
        await supabase.auth.signOut();
        return NextResponse.json(
          {
            error:
              "This account is registered as a Player/User. Switch to the User tab to sign in.",
          },
          { status: 403 }
        );
      }

      const res = NextResponse.json({
        ok: true,
        redirectTo: "/owner/dashboard",
        portal: "OWNER",
      });
      res.cookies.set(ADMIN_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    if (allowlistedAdmin && verifyLocalAdminPassword(password)) {
      const res = NextResponse.json({
        ok: true,
        redirectTo: "/admin/dashboard",
        portal: "ADMIN",
      });
      res.cookies.set(ADMIN_COOKIE_NAME, createSignedAdminToken(normalizedEmail), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 12 * 60 * 60,
      });
      return res;
    }

    return NextResponse.json(
      { error: friendlyAuthError(error?.message ?? "Invalid email or password.") },
      { status: 401 }
    );
  }

  // Prototype mode (Supabase not configured)
  if (allowlistedAdmin) {
    if (!verifyLocalAdminPassword(password)) {
      return NextResponse.json(
        { error: "Incorrect email or password." },
        { status: 401 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      redirectTo: "/admin/dashboard",
      portal: "ADMIN",
    });
    res.cookies.set(ADMIN_COOKIE_NAME, createSignedAdminToken(normalizedEmail), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    res.cookies.set(USER_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
    return res;
  }

  const localOwnerAuth = await authenticateLocalPortalAccountAsync(normalizedEmail, password, "OWNER");
  if (!localOwnerAuth.ok) {
    return NextResponse.json(
      { error: localOwnerAuth.error },
      { status: localOwnerAuth.status }
    );
  }

  const res = NextResponse.json({
    ok: true,
    redirectTo: "/owner/dashboard",
    portal: "OWNER",
  });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.set(
    USER_COOKIE_NAME,
    createSignedUserToken({
      userId: localOwnerAuth.account.id,
      email: localOwnerAuth.account.email,
      fullName: localOwnerAuth.account.fullName,
      role: "OWNER",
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
