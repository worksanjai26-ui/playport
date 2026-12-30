import { cache } from "react";
import { getAdminCookieSession, isAllowlistedAdminEmail } from "@/lib/admin-auth";
import { getUserCookieSession } from "@/lib/portal-auth";
import { adminSiteReady, isAdminSite } from "@/lib/admin-site";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  fullName: string;
  roles: UserRole[];
  supabaseConfigured: boolean;
}

/**
 * Resolves the current user and authoritative roles from Supabase Auth + public.user_roles,
 * or verified signed local portal cookies when Supabase is not configured.
 * Never trusts roles sent by the browser and never auto-authenticates a demo user.
 * Checked once per page load: the layout and the page share the answer.
 */
export const getAuthenticatedUser = cache(async (): Promise<AuthenticatedContext | null> => {
  if (!isSupabaseConfigured()) {
    const localSession = await getUserCookieSession();
    if (!localSession) return null;
    return {
      userId: localSession.userId,
      email: localSession.email,
      fullName: localSession.fullName,
      roles: [localSession.role],
      supabaseConfigured: false,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("users")
      .select("full_name, email, account_status")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", user.id),
  ]);

  if (profile?.account_status && profile.account_status !== "ACTIVE") {
    return null;
  }

  const roles = (roleRows ?? []).map((r) => r.role as UserRole);
  return {
    userId: user.id,
    email: profile?.email ?? user.email ?? "",
    fullName: profile?.full_name ?? user.user_metadata?.full_name ?? "PlayPort User",
    roles: roles.length > 0 ? roles : ["CUSTOMER"],
    supabaseConfigured: true,
  };
});

export function hasRole(ctx: AuthenticatedContext | null, role: UserRole): boolean {
  if (!ctx) return false;
  return ctx.roles.includes(role);
}

/**
 * Authoritative Admin session check for /admin/* routes and /api/admin/* endpoints.
 * Requires either an active Supabase ADMIN account OR a verified signed HttpOnly admin
 * session cookie matching an authorized admin allowlist email. Checked once per page load.
 */
export const getAdminSession = cache(async (): Promise<{
  email: string;
  userId: string;
  fullName: string;
} | null> => {
  // On the admin link, only its own sign-in counts. Player and owner accounts don't, whatever their role.
  if (isAdminSite()) {
    const session = adminSiteReady() ? await getAdminCookieSession() : null;
    return session && { email: session.email, userId: "admin-session", fullName: "Platform Administrator" };
  }

  const authUser = await getAuthenticatedUser();
  if (authUser && hasRole(authUser, "ADMIN")) {
    return {
      email: authUser.email,
      userId: authUser.userId,
      fullName: authUser.fullName,
    };
  }

  const cookieSession = await getAdminCookieSession();
  if (cookieSession && (await isAllowlistedAdminEmail(cookieSession.email))) {
    // Also check Supabase allowlisted user if Supabase is active
    if (authUser && authUser.email.toLowerCase() === cookieSession.email.toLowerCase()) {
      return {
        email: authUser.email,
        userId: authUser.userId,
        fullName: authUser.fullName,
      };
    }
    return {
      email: cookieSession.email,
      userId: "admin-session",
      fullName: "Platform Administrator",
    };
  }

  return null;
});
