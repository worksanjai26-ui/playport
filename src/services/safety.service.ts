import { cache } from "react";
import { closeLocalReports, localBlocksOf, readLocalSafety, setLocalBlock } from "@/lib/local-safety";
import { readPortalAccountsAsync } from "@/lib/portal-auth";
import { groupReports, type ReportedItem, type ReportTarget } from "@/lib/safety";
import { SAMPLE_SOCIAL_PROFILES } from "@/lib/social-sample-data";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const DEFAULT_AVATAR = "/images/athletes/turf-night.jpg";

export interface BlockedPerson {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string;
}

/** Everyone with a profile while Supabase isn't set up. */
async function localPeople(): Promise<BlockedPerson[]> {
  const accounts = await readPortalAccountsAsync();
  return [
    ...SAMPLE_SOCIAL_PROFILES.map((p) => ({ id: p.id, username: p.username, full_name: p.full_name, avatar_url: p.avatar_url })),
    ...accounts.map((a) => ({ id: a.id, username: a.username ?? "", full_name: a.fullName, avatar_url: a.avatarUrl ?? DEFAULT_AVATAR })),
  ];
}

/** Ids of the people this user blocked. Read once per page load. */
export const getBlockedIds = cache(async (userId?: string): Promise<string[]> => {
  if (!userId) return [];
  if (!isSupabaseConfigured()) return localBlocksOf(userId);
  const supabase = await createServerSupabaseClient();
  // Before migration 0015 has run this is an error, and nobody is blocked.
  const { data } = (await supabase?.from("user_blocks").select("blocked_id").eq("blocker_id", userId)) ?? { data: null };
  return (data ?? []).map((b) => b.blocked_id as string);
});

/** The people this user blocked, for the list in Settings. */
export async function getBlockedPeople(userId?: string): Promise<BlockedPerson[]> {
  const ids = await getBlockedIds(userId);
  if (ids.length === 0) return [];
  if (!isSupabaseConfigured()) return (await localPeople()).filter((p) => ids.includes(p.id));
  // People can only read their own row, so names come through the server key.
  const db = createAdminSupabaseClient() ?? (await createServerSupabaseClient());
  const { data } = (await db?.from("users").select("id, username, full_name, avatar_url").in("id", ids)) ?? { data: null };
  return (data ?? []).map((u) => ({
    id: u.id,
    username: u.username ?? "",
    full_name: u.full_name ?? "Player",
    avatar_url: u.avatar_url ?? DEFAULT_AVATAR,
  }));
}

/** Blocks or unblocks a person, given their id or (from a chat) their username. */
export async function setBlock(userId: string, who: { id?: string; username?: string }, on: boolean): Promise<{ error?: string }> {
  const name = who.username?.replace(/^@/, "").toLowerCase();
  if (!isSupabaseConfigured()) {
    const person = (await localPeople()).find((p) => (who.id ? p.id === who.id : p.username.toLowerCase() === name));
    if (!person) return { error: "We couldn't find that person." };
    if (person.id === userId) return { error: "You can't block yourself." };
    setLocalBlock(userId, person.id, on);
    return {};
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { error: "Something went wrong. Try again." };
  let id = who.id;
  if (!id && name) {
    const { data } = await (createAdminSupabaseClient() ?? supabase)
      .from("users")
      .select("id")
      .ilike("username", name.replace(/[\\%_]/g, "\\$&"))
      .maybeSingle();
    id = data?.id;
  }
  if (!id) return { error: "We couldn't find that person." };
  if (id === userId) return { error: "You can't block yourself." };
  const row = { blocker_id: userId, blocked_id: id };
  const blocks = supabase.from("user_blocks");
  const { error } = on ? await blocks.upsert(row, { ignoreDuplicates: true }) : await blocks.delete().match(row);
  return error ? { error: "Something went wrong. Try again." } : {};
}

/** Open reports for the Admin Console. Call only after checking for an admin. */
export async function getOpenReports(): Promise<ReportedItem[]> {
  if (!isSupabaseConfigured()) return groupReports(readLocalSafety().reports);
  const { data } = (await createAdminSupabaseClient()
    ?.from("content_reports")
    .select("reporter_id, target_type, target_id, body, photo_url, reason, created_at, author:author_id(full_name)")
    .eq("status", "OPEN")
    .order("created_at", { ascending: false })
    .limit(500)) ?? { data: null };
  return groupReports(
    (data ?? []).map((r) => ({
      reporter_id: r.reporter_id,
      type: r.target_type as ReportTarget,
      target_id: r.target_id,
      author_name: (r.author as unknown as { full_name?: string } | null)?.full_name ?? "Deleted account",
      body: r.body,
      photo_url: r.photo_url || null,
      reason: r.reason,
      created_at: r.created_at,
    }))
  );
}

/** Removes the reported post or comment, or keeps it, and closes its reports. */
export async function closeReport(type: ReportTarget, id: string, remove: boolean): Promise<{ error?: string }> {
  if (!isSupabaseConfigured()) {
    closeLocalReports(id, remove);
    return {};
  }
  const db = createAdminSupabaseClient();
  if (!db) return { error: "The server key for Supabase is missing." };
  if (remove) {
    // Posts are only hidden, so a mistake can be put right in the database.
    const { error } =
      type === "POST"
        ? await db.from("community_posts").update({ is_published: false }).eq("id", id)
        : await db.from("community_comments").delete().eq("id", id);
    if (error) return { error: error.message };
  }
  const { error } = await db
    .from("content_reports")
    .update({ status: remove ? "REMOVED" : "KEPT" })
    .match({ target_type: type, target_id: id, status: "OPEN" });
  return error ? { error: error.message } : {};
}
