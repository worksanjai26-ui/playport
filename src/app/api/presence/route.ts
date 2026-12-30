import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAuthenticatedUser } from "@/services/auth.service";
import { getPresence, markSeen } from "@/services/presence.service";

const schema = z.object({ chat: z.string().uuid().optional() });

/** Says you're here and, with an open chat, answers when the other player was last here. */
export async function POST(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const { chat } = schema.safeParse(await request.json().catch(() => ({}))).data ?? {};
  if (!isSupabaseConfigured()) return NextResponse.json({ presence: null });
  try {
    const [presence] = await Promise.all([chat ? getPresence(auth.userId, chat) : null, markSeen()]);
    return NextResponse.json({ presence });
  } catch {
    return NextResponse.json({ presence: null });
  }
}
