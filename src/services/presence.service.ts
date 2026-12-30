import { ACTIVE_MS } from "@/lib/last-seen";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ConversationSummary } from "@/types";

/** "I'm here": called every minute while PlayPort is open. */
export async function markSeen(): Promise<void> {
  await (await createServerSupabaseClient())?.rpc("touch_presence");
}

/**
 * Adds who the other player is, and whether they're active or when they last were.
 * Someone who turned off "Show when I'm active" shows neither.
 */
export async function completeDirectChats(chats: ConversationSummary[], userId: string): Promise<ConversationSummary[]> {
  const ids = chats.filter((c) => c.kind === "DIRECT").map((c) => c.id);
  const admin = createAdminSupabaseClient();
  if (ids.length === 0 || !admin) return chats;
  // `ids` are chats this player is in, so the other person in each is someone they may see.
  const { data: others } = await admin.from("conversation_participants").select("conversation_id, user_id").in("conversation_id", ids).neq("user_id", userId);
  const userIds = [...new Set((others ?? []).map((o) => o.user_id as string))];
  if (userIds.length === 0) return chats;
  const [{ data: users }, { data: seen }] = await Promise.all([
    admin.from("users").select("id, full_name, username, avatar_url, privacy_settings").in("id", userIds),
    admin.from("user_presence").select("user_id, seen_at").in("user_id", userIds),
  ]);
  const now = Date.now();
  return chats.map((c) => {
    const otherId = c.kind === "DIRECT" ? others?.find((o) => o.conversation_id === c.id)?.user_id : undefined;
    const user = users?.find((u) => u.id === otherId);
    if (!user) return c;
    const hidden = (user.privacy_settings as { showOnlineStatus?: boolean } | null)?.showOnlineStatus === false;
    const seenAt = hidden ? null : ((seen?.find((s) => s.user_id === otherId)?.seen_at as string | undefined) ?? null);
    return {
      ...c,
      title: user.full_name ?? c.title,
      avatar_url: user.avatar_url ?? c.avatar_url,
      participant_id: user.id,
      participant_username: user.username,
      is_online: seenAt !== null && now - new Date(seenAt).getTime() < ACTIVE_MS,
      last_seen_at: seenAt,
    };
  });
}

/** The other player in one chat, if you're in it. */
export async function getPresence(userId: string, conversationId: string) {
  const admin = createAdminSupabaseClient();
  if (!admin) return null;
  const { data: mine } = await admin.from("conversation_participants").select("user_id").eq("conversation_id", conversationId).eq("user_id", userId).maybeSingle();
  if (!mine) return null;
  const [chat] = await completeDirectChats([{ id: conversationId, kind: "DIRECT", title: "", avatar_url: "", unread_count: 0, last_message_preview: "", last_message_at: "", messages: [] }], userId);
  return { is_online: chat.is_online ?? false, last_seen_at: chat.last_seen_at ?? null };
}
