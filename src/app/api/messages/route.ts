import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/services/auth.service";
import { addLocalGameMessage, deleteLocalGameMessage, editLocalGameMessage } from "@/services/game.service";
import { getConversationsForUser } from "@/services/social.service";
import { EDIT_MINUTES } from "@/lib/edit-message";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { editMessageSchema, sendMessageSchema } from "@/lib/validations";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kindParam = searchParams.get("kind");
  const kind =
    kindParam === "ARENA" || kindParam === "DIRECT" ? kindParam : undefined;
  const authUser = await getAuthenticatedUser();

  const data = await getConversationsForUser(authUser?.userId, kind);
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid message payload" },
      { status: 400 }
    );
  }

  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { error: "Sign in to send messages" },
      { status: 401 }
    );
  }

  if (isSupabaseConfigured()) {

    const supabase = await createServerSupabaseClient();
    if (!supabase) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }

    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: parsed.data.conversationId,
        sender_id: authUser.userId,
        body: parsed.data.body,
        attachment_url: parsed.data.attachmentUrl ?? null,
        attachment_type: parsed.data.attachmentType ?? null,
        ...(parsed.data.voice ? { voice_seconds: parsed.data.voice.seconds, voice_bars: parsed.data.voice.bars } : {}),
        ...(parsed.data.replyTo ? { reply_to: parsed.data.replyTo } : {}),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ message: data, persisted: true }, { status: 201 });
  }

  // Game chats are kept, so everyone in the game sees the message.
  const saved = addLocalGameMessage(authUser, parsed.data.conversationId, parsed.data);
  if (saved) return NextResponse.json({ message: saved, persisted: true }, { status: 201 });

  return NextResponse.json(
    {
      ok: true,
      persisted: false,
      message: {
        id: `local-${Date.now()}`,
        conversation_id: parsed.data.conversationId,
        sender_id: "self",
        sender_name: "You",
        body: parsed.data.body,
        attachment_url: parsed.data.attachmentUrl ?? null,
        attachment_type: parsed.data.attachmentType ?? null,
        ...(parsed.data.voice ? { voice_seconds: parsed.data.voice.seconds, voice_bars: parsed.data.voice.bars } : {}),
        reply_to: parsed.data.replyTo ?? null,
        is_read: true,
        created_at: new Date().toISOString(),
      },
    },
    { status: 201 }
  );
}

/** Changes the words of your own message, for 15 minutes after sending it. */
export async function PATCH(request: Request) {
  const parsed = editMessageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Write something first." }, { status: 400 });
  const { id, body } = parsed.data;
  const authUser = await getAuthenticatedUser();
  if (!authUser) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  if (!isSupabaseConfigured()) {
    // Sample chats aren't kept anywhere, so what you sent there only lives on screen.
    const editedAt = id.startsWith("local-") ? new Date().toISOString() : editLocalGameMessage(authUser.userId, id, body);
    if (editedAt) return NextResponse.json({ edited_at: editedAt });
    return NextResponse.json({ error: `You can edit your own messages for ${EDIT_MINUTES} minutes after sending.` }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Messages can't be reached right now. Try again in a minute." }, { status: 503 });
  const { data, error } = await supabase.rpc("edit_my_message", { p_message_id: id, p_body: body });
  if (!error) return NextResponse.json({ edited_at: data });
  const text = error.code === "P0001" ? error.message : error.code === "PGRST202" ? "Editing isn't switched on yet." : "That didn't save. Try again.";
  return NextResponse.json({ error: text }, { status: 400 });
}

/** Deletes your own message for everyone in the chat. */
export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id || id.length > 100) return NextResponse.json({ error: "Pick a message to delete." }, { status: 400 });
  const authUser = await getAuthenticatedUser();
  if (!authUser) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  if (!isSupabaseConfigured()) {
    // Sample chats aren't kept anywhere, so what you sent there only lives on screen.
    if (id.startsWith("local-") || deleteLocalGameMessage(authUser.userId, id)) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: "You can only delete your own messages." }, { status: 403 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Messages can't be reached right now. Try again in a minute." }, { status: 503 });
  const { error } = await supabase.rpc("delete_my_message", { p_message_id: id });
  if (!error) return NextResponse.json({ ok: true });
  // P0001 is our own message; anything else isn't for players to read.
  const text = error.code === "P0001" ? error.message : error.code === "PGRST202" ? "Deleting for everyone isn't switched on yet." : "That didn't delete. Try again.";
  return NextResponse.json({ error: text }, { status: 400 });
}
