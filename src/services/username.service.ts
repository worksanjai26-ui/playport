import { isLocalUsernameFreeAsync } from "@/lib/portal-auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeUsername, usernameProblem } from "@/lib/username";

export type UsernameCheck =
  | { available: true; username: string }
  | { available: false; username: string; reason: string };

/**
 * Is this @username free? Checks the format first, then the accounts.
 * `exceptUserId` lets someone keep their own current name.
 */
export async function checkUsername(raw: string, exceptUserId?: string): Promise<UsernameCheck> {
  const username = normalizeUsername(raw);
  const problem = usernameProblem(username);
  if (problem) return { available: false, username, reason: problem };

  const taken: UsernameCheck = { available: false, username, reason: `@${username} is already taken. Try another.` };

  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return { available: true, username };
    if (exceptUserId) {
      const { data: me } = await supabase.from("users").select("username").eq("id", exceptUserId).maybeSingle();
      if (me?.username?.toLowerCase() === username) return { available: true, username };
    }
    const { data, error } = await supabase.rpc("is_username_available", { p_username: username });
    // Before migration 0006 runs the check can't be made here; the database's unique rule still applies.
    if (error) return { available: true, username };
    return data === true ? { available: true, username } : taken;
  }

  return (await isLocalUsernameFreeAsync(username, exceptUserId)) ? { available: true, username } : taken;
}
