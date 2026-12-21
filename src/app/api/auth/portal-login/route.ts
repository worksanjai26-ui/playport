import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createSignedAdminToken,
  isAllowlistedAdminEmail,
  verifyLocalAdminPassword,
} from "@/lib/admin-auth";
import { AUTH_NOT_CONFIGURED, friendlyAuthError } from "@/lib/auth-errors";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validations";

const portalLoginSchema = loginSchema.extend({
  portal: z.enum(["USER", "OWNER"]).default("USER"),
});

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

  // STRICT RULE: Admin access is ONLY evaluated when signing in via the Arena Owner portal.
  // Signing in via the User portal stays strictly a customer login.
  if (portal === "USER") {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: AUTH_NOT_CONFIGURED }, { status: 503 });
    }

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: AUTH_NOT_CONFIGURED }, { status: 503 });
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      return NextResponse.json(
        { error: friendlyAuthError(error.message) },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true, redirectTo: "/" });
    // Clear any stale admin cookie when explicitly signing in as a regular User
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
      // Check DB ADMIN role or allowlist status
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
        return NextResponse.json(
          {
            error:
              "This account is registered as a Player/User. Switch to the User tab to sign in.",
          },
          { status: 403 }
        );
      }

      return NextResponse.json({
        ok: true,
        redirectTo: "/owner/dashboard",
        portal: "OWNER",
      });
    }

    // If Supabase auth failed, check whether it's an allowlisted admin using env credential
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

  // Prototype mode (Supabase not configured): allowlisted admin emails authenticate via salted scrypt env credential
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
    return res;
  }

  return NextResponse.json(
    {
      error:
        "Incorrect credentials or Supabase Auth is not configured for regular Arena Owner accounts yet.",
    },
    { status: 401 }
  );
}
