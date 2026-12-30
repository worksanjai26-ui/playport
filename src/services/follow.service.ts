import { readLocalFollows, type FollowEdge } from "@/lib/local-follows";
import { readPortalAccountsAsync } from "@/lib/portal-auth";
import { SAMPLE_SOCIAL_PROFILES } from "@/lib/social-sample-data";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { FollowPerson } from "@/types";

export interface FollowLists {
  followers: FollowPerson[];
  following: FollowPerson[];
  /** The player turned off "Public profile", so only they can see their lists. */
  hidden: boolean;
}

/** The longest list shown at once; the counts on the profile are always exact. */
const LIST_LIMIT = 200;

/** A steady made-up web of follows between the sample players, so their lists aren't empty. */
const SAMPLE_FOLLOWS: FollowEdge[] = SAMPLE_SOCIAL_PROFILES.flatMap((a, i) =>
  SAMPLE_SOCIAL_PROFILES.flatMap((b, j) =>
    i !== j && (i * 7 + j * 3) % 5 < 3 ? [{ follower: a.id, following: b.id }] : []
  )
);

const localFollows = () => [...readLocalFollows(), ...SAMPLE_FOLLOWS];

export async function getFollowCounts(userId: string): Promise<{ followers: number; following: number }> {
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    if (!supabase) return { followers: 0, following: 0 };
    const count = (column: "follower_id" | "following_id") =>
      supabase.from("user_follows").select("*", { count: "exact", head: true }).eq(column, userId);
    const [followers, following] = await Promise.all([count("following_id"), count("follower_id")]);
    return { followers: followers.count ?? 0, following: following.count ?? 0 };
  }
  const edges = localFollows();
  return {
    followers: edges.filter((e) => e.following === userId).length,
    following: edges.filter((e) => e.follower === userId).length,
  };
}

export async function isFollowing(viewerId: string | undefined, userId: string): Promise<boolean> {
  if (!viewerId) return false;
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabaseClient();
    const { data } = (await supabase
      ?.from("user_follows")
      .select("follower_id")
      .match({ follower_id: viewerId, following_id: userId })
      .maybeSingle()) ?? { data: null };
    return Boolean(data);
  }
  return readLocalFollows().some((e) => e.follower === viewerId && e.following === userId);
}

/** The people behind a profile's Followers and Following numbers, newest first. */
export async function getFollowLists(username: string, viewerId: string): Promise<FollowLists | null> {
  const clean = username.replace(/^@/, "").toLowerCase();
  return isSupabaseConfigured() ? databaseLists(clean, viewerId) : localLists(clean, viewerId);
}

async function databaseLists(username: string, viewerId: string): Promise<FollowLists | null> {
  const supabase = await createServerSupabaseClient();
  // People can only read their own row, so names come through the server key: public details only.
  const people = createAdminSupabaseClient() ?? supabase;
  if (!supabase || !people) return null;

  const { data: owner } = await people
    .from("users")
    .select("id, privacy_settings")
    .ilike("username", username.replace(/[\\%_]/g, "\\$&"))
    .maybeSingle();
  if (!owner) return null;
  if (owner.privacy_settings?.publicProfile === false && owner.id !== viewerId) {
    return { followers: [], following: [], hidden: true };
  }

  const edges = (own: "follower_id" | "following_id", other: "follower_id" | "following_id") =>
    supabase
      .from("user_follows")
      .select(other)
      .eq(own, owner.id)
      .order("created_at", { ascending: false })
      .limit(LIST_LIMIT)
      .then(({ data }) => (data ?? []).map((row) => (row as Record<string, string>)[other]));
  const [followerIds, followingIds] = await Promise.all([
    edges("following_id", "follower_id"),
    edges("follower_id", "following_id"),
  ]);
  const ids = [...new Set([...followerIds, ...followingIds])];
  if (ids.length === 0) return { followers: [], following: [], hidden: false };

  const [{ data: rows }, { data: mine }] = await Promise.all([
    people.from("users").select("id, username, full_name, avatar_url").in("id", ids).eq("account_status", "ACTIVE"),
    supabase.from("user_follows").select("following_id").eq("follower_id", viewerId).in("following_id", ids),
  ]);
  const iFollow = new Set((mine ?? []).map((m) => m.following_id as string));
  const byId = new Map<string, FollowPerson>(
    (rows ?? [])
      .filter((r) => r.username)
      .map((r) => [
        r.id,
        {
          id: r.id,
          username: r.username,
          full_name: r.full_name ?? r.username,
          avatar_url: r.avatar_url ?? null,
          is_following: iFollow.has(r.id),
          is_me: r.id === viewerId,
        },
      ])
  );
  const pick = (list: string[]) => list.flatMap((id) => byId.get(id) ?? []);
  return { followers: pick(followerIds), following: pick(followingIds), hidden: false };
}

async function localLists(username: string, viewerId: string): Promise<FollowLists | null> {
  const accounts = (await readPortalAccountsAsync()).filter((a) => a.username && a.status === "ACTIVE");
  const everyone = [
    ...SAMPLE_SOCIAL_PROFILES,
    ...accounts.map((a) => ({
      id: a.id,
      username: a.username!,
      full_name: a.fullName,
      avatar_url: a.avatarUrl ?? null,
      is_verified: false,
    })),
  ];
  const owner = everyone.find((p) => p.username.toLowerCase() === username);
  if (!owner) return null;

  const edges = localFollows();
  const pick = (ids: string[]): FollowPerson[] =>
    ids.flatMap((id) => {
      const p = everyone.find((x) => x.id === id);
      if (!p) return [];
      return {
        id: p.id,
        username: p.username,
        full_name: p.full_name,
        avatar_url: p.avatar_url,
        is_verified: p.is_verified,
        is_following: edges.some((e) => e.follower === viewerId && e.following === id),
        is_me: id === viewerId,
      };
    });
  return {
    followers: pick(edges.filter((e) => e.following === owner.id).map((e) => e.follower)),
    following: pick(edges.filter((e) => e.follower === owner.id).map((e) => e.following)),
    hidden: false,
  };
}
