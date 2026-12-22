import { NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COOKIE_NAME } from "@/lib/admin-auth";
import { USER_COOKIE_NAME } from "@/lib/portal-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getViewer } from "@/services/viewer.service";

/** The player must type DELETE (capitals) in the app; the server checks it again. */
const schema = z.object({ confirm: z.literal("DELETE") });

export async function DELETE(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!schema.safeParse(body).success) {
    return NextResponse.json({ error: "Type DELETE to confirm" }, { status: 400 });
  }

  const { user, realUserId } = await getViewer();
  if (!user) return NextResponse.json({ error: "Log in first" }, { status: 401 });
  if (!realUserId) {
    return NextResponse.json({ error: "This account can't be deleted from the app. Contact support." }, { status: 409 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Account deletion isn't available right now" }, { status: 503 });

  const { error } = await admin.auth.admin.deleteUser(realUserId);
  if (error) {
    return NextResponse.json(
      { error: "We couldn't delete your account. Contact support and we'll do it for you." },
      { status: 500 },
    );
  }

  const supabase = await createServerSupabaseClient();
  await supabase?.auth.signOut().catch(() => {});
  const res = NextResponse.json({ deleted: true });
  for (const name of [ADMIN_COOKIE_NAME, USER_COOKIE_NAME]) {
    res.cookies.set(name, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
  }
  return res;
}
