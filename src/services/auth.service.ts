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
 * Resolves the current user and authoritative roles from Supabase Auth + public.user_roles.
 * Never trusts roles sent by the browser.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedContext | null> {
  if (!isSupabaseConfigured()) {
    return null;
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
}

export function hasRole(ctx: AuthenticatedContext | null, role: UserRole): boolean {
  if (!ctx) return false;
  return ctx.roles.includes(role);
}
