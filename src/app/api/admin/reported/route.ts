import { NextResponse } from "next/server";
import { logAdminAction } from "@/services/admin.service";
import { getAdminSession } from "@/services/auth.service";
import { closeReport, getOpenReports } from "@/services/safety.service";

/** Removes a reported post or comment, or keeps it. */
export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin authorization required" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const type = body?.type === "POST" ? "POST" : "COMMENT";
  const remove = body?.remove === true;
  const item = (await getOpenReports()).find((r) => r.type === type && r.id === body?.id);
  if (!item) {
    return NextResponse.json({ error: "Someone already handled this report." }, { status: 404 });
  }
  const { error } = await closeReport(type, item.id, remove);
  if (error) {
    return NextResponse.json({ error }, { status: 400 });
  }
  await logAdminAction(
    session.email,
    `${remove ? "REMOVE" : "KEEP"}_${type}`,
    type === "POST" ? "community_posts" : "community_comments",
    item.id,
    `${item.author_name}: ${item.body.slice(0, 60)}`
  );
  return NextResponse.json({ ok: true });
}
