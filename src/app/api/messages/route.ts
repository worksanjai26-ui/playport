import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getConversationsForUser } from "@/services/social.service";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sendMessageSchema } from "@/lib/validations";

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

  if (isSupabaseConfigured()) {
    if (!authUser) {
      return NextResponse.json(
        { error: "Sign in to send persistent messages" },
        { status: 401 }
      );
    }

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
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await supabase
      .from("conversations")
      .update({
        last_message_preview: parsed.data.body || "Shared attachment",
        last_message_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.conversationId);

    return NextResponse.json({ message: data, persisted: true }, { status: 201 });
  }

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
        is_read: true,
        created_at: new Date().toISOString(),
      },
    },
    { status: 201 }
  );
}
