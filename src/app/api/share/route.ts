import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/services/auth.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SAMPLE_CONVERSATIONS } from "@/lib/social-sample-data";

/** Someone you can send a post to: a person you follow, or someone you already chat with. */
export interface ShareTarget {
  /** "user:<id>" for someone you follow, "chat:<id>" for an existing chat. */
  key: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
}

/** People to share with: chats you already have first, then everyone you follow. */
export async function GET() {
  const me = await getAuthenticatedUser();
  if (!me) return NextResponse.json({ error: "Sign in to share with people." }, { status: 401 });

  if (!isSupabaseConfigured()) {
    const targets: ShareTarget[] = SAMPLE_CONVERSATIONS.filter((c) => c.kind === "DIRECT").map((c) => ({
      key: `chat:${c.id}`,
      name: c.title,
      username: c.participant_username ?? null,
      avatarUrl: c.avatar_url,
    }));
    return NextResponse.json({ targets, sample: true });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Sharing isn't available right now." }, { status: 503 });

  const { data: follows } = await supabase
    .from("user_follows")
    .select("following_id, created_at")
    .eq("follower_id", me.userId)
    .order("created_at", { ascending: false })
    .limit(200);
  const ids = (follows ?? []).map((f) => f.following_id as string);
  const { data: people } = ids.length
    ? await supabase.from("users").select("id, full_name, username, avatar_url").in("id", ids)
    : { data: [] as { id: string; full_name: string | null; username: string | null; avatar_url: string | null }[] };
  const byId = new Map((people ?? []).map((p) => [p.id, p]));
  const targets: ShareTarget[] = ids
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => ({
      key: `user:${p.id}`,
      name: p.full_name || (p.username ? `@${p.username}` : "Player"),
      username: p.username,
      avatarUrl: p.avatar_url,
    }));
  return NextResponse.json({ targets, sample: false });
}

const sendSchema = z.object({
  targets: z.array(z.string().regex(/^(user|chat):[\w-]{1,64}$/)).min(1, "Pick at least one person.").max(15, "Send to 15 people at most at once."),
  // Only links to PlayPort itself, so this can't be used to spread other links.
  path: z.string().regex(/^\/[\w\-/?=&%.]*$/, "That link can't be shared.").max(300),
  note: z.string().trim().max(500).default(""),
});

/** Send a post's link as a message to each person picked. */
export async function POST(request: Request) {
  const me = await getAuthenticatedUser();
  if (!me) return NextResponse.json({ error: "Sign in to share with people." }, { status: 401 });

  const parsed = sendSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check what you're sending." }, { status: 400 });
  }
  const { targets, path, note } = parsed.data;
  const origin = new URL(request.url).origin;
  const body = [note, `${origin}${path}`].filter(Boolean).join("\n");

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ sent: targets.length, failed: 0, sample: true });
  }
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Sharing isn't available right now." }, { status: 503 });

  let sent = 0;
  let failed = 0;
  for (const t of targets) {
    const [kind, id] = t.split(":");
    let conversationId = id;
    if (kind === "user") {
      // Reuses your chat with them, or starts one (only for people you follow).
      const { data: follow } = await supabase
        .from("user_follows")
        .select("following_id")
        .eq("follower_id", me.userId)
        .eq("following_id", id)
        .maybeSingle();
      if (!follow) {
        failed++;
        continue;
      }
      const { data, error } = await supabase.rpc("start_direct_conversation", { p_other_user_id: id });
      if (error || !data) {
        failed++;
        continue;
      }
      conversationId = data as string;
    }
    const { error } = await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: me.userId, body });
    if (error) failed++;
    else sent++;
  }
  return NextResponse.json({ sent, failed, sample: false }, { status: sent ? 200 : 400 });
}
