import { cleanReferralCode, newReferralCode, REFERRAL, referralBonuses, type ReferralClaim } from "@/lib/referral";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { CoinBonus } from "@/lib/wallet";

/** A unique rule in the database said no. */
const TAKEN = "23505";
const LATER = "Invite codes aren't available right now. Try again later.";

/** The player's own invite code, made the first time it's needed. Null when invites aren't set up yet. */
export async function getReferralCode(userId?: string): Promise<string | null> {
  const admin = userId ? createAdminSupabaseClient() : null;
  if (!admin) return null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await admin.from("referral_codes").select("code").eq("user_id", userId).maybeSingle();
    if (error) return null;
    if (data) return data.code as string;
    // Someone else has this code, or another tab just made ours: go round again.
    const { error: failed } = await admin.from("referral_codes").insert({ user_id: userId, code: newReferralCode() });
    if (failed && failed.code !== TAKEN) return null;
  }
  return null;
}

/** Can this account still use a friend's code? False when it already has, or invites aren't set up. */
export async function canUseInvite(userId?: string): Promise<boolean> {
  const admin = userId ? createAdminSupabaseClient() : null;
  if (!admin) return false;
  const { data, error } = await admin.from("referral_claims").select("friend_id").eq("friend_id", userId).maybeSingle();
  return !error && !data;
}

/** `wrongCode`: the code itself is the problem, not our end. */
type Found = { ok: true; inviterId: string } | { ok: false; error: string; wrongCode: boolean };

/** Who a typed code belongs to. */
export async function findInviter(raw: string): Promise<Found> {
  const code = cleanReferralCode(raw);
  if (!code) return { ok: false, error: "That isn't an invite code. It looks like PLAY-7K4QZ2.", wrongCode: true };
  const admin = createAdminSupabaseClient();
  if (!admin) return { ok: false, error: LATER, wrongCode: false };
  const { data, error } = await admin.from("referral_codes").select("user_id").eq("code", code).maybeSingle();
  if (error) return { ok: false, error: LATER, wrongCode: false };
  return data
    ? { ok: true, inviterId: data.user_id as string }
    : { ok: false, error: "No one has this code. Check it with your friend.", wrongCode: true };
}

export type ClaimResult = { ok: true; coins: number } | { ok: false; error: string };

/** Uses a friend's code. The database allows this once per account. */
export async function redeemInvite(userId: string, raw: string): Promise<ClaimResult> {
  const found = await findInviter(raw);
  if (!found.ok) return { ok: false, error: found.error };
  if (found.inviterId === userId) return { ok: false, error: "This is your own code. Enter a friend's code." };
  const { error } = await createAdminSupabaseClient()!.from("referral_claims").insert({
    friend_id: userId,
    inviter_id: found.inviterId,
    friend_coins: REFERRAL.friendGets,
    inviter_coins: REFERRAL.youGet,
  });
  if (!error) return { ok: true, coins: REFERRAL.friendGets };
  if (error.code !== TAKEN) return { ok: false, error: LATER };
  return {
    ok: false,
    error: error.message.includes("one_way")
      ? "This friend joined with your code, so you can't use theirs."
      : "You've already used an invite code. Each account can use one.",
  };
}

/** Coins from invites, for the wallet. */
export async function getReferralBonuses(userId?: string): Promise<CoinBonus[]> {
  const admin = userId ? createAdminSupabaseClient() : null;
  if (!userId || !admin) return [];
  const { data, error } = await admin
    .from("referral_claims")
    .select("friend_id, inviter_id, friend_coins, inviter_coins, created_at")
    .or(`friend_id.eq.${userId},inviter_id.eq.${userId}`);
  if (error || !data?.length) return [];
  const claims = data as ReferralClaim[];
  const friends = claims.filter((c) => c.inviter_id === userId).map((c) => c.friend_id);
  const { data: bookings } = friends.length
    ? await admin
        .from("bookings")
        .select("customer_id, status, booking_items(start_at, end_at)")
        .in("customer_id", friends)
        .in("status", ["CONFIRMED", "COMPLETED"])
    : { data: [] };
  return referralBonuses(userId, claims, bookings ?? []);
}
