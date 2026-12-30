import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, createSignedAdminToken, verifyLocalAdminPassword } from "@/lib/admin-auth";
import { adminSiteEmail, adminSiteReady, isAdminSite } from "@/lib/admin-site";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

const WINDOW_MS = 15 * 60_000;
const MAX_TRIES = 5;
/** Wrong tries by address. The database keeps them too, since the server can restart at any time. */
const tries = new Map<string, number[]>();

async function triesFrom(ip: string): Promise<number> {
  const since = Date.now() - WINDOW_MS;
  const here = (tries.get(ip) ?? []).filter((t) => t > since);
  tries.set(ip, here);
  const { count } = (await createAdminSupabaseClient()
    ?.from("audit_logs")
    .select("id", { count: "exact", head: true })
    .eq("action", "ADMIN_LOGIN_FAILED")
    .eq("ip_address", ip)
    .gte("created_at", new Date(since).toISOString())) ?? { count: 0 };
  return Math.max(here.length, count ?? 0);
}

/** The only way in on the admin link: one email, one password, both set on the server. */
export async function POST(request: Request) {
  if (!isAdminSite()) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!adminSiteReady()) return NextResponse.json({ error: "The admin account isn't set up yet." }, { status: 503 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if ((await triesFrom(ip)) >= MAX_TRIES) {
    return NextResponse.json({ error: "Too many tries. Wait 15 minutes and try again." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  const digest = (s: string) => crypto.createHash("sha256").update(s).digest();
  // Both are always checked, so the reply doesn't tell which one was wrong.
  const passwordOk = verifyLocalAdminPassword(password);
  const emailOk = crypto.timingSafeEqual(digest(email), digest(adminSiteEmail()));

  const log = (action: string) =>
    createAdminSupabaseClient()?.from("audit_logs").insert({ action, entity_type: "admin", ip_address: ip, details: { actor: "admin link" } });

  if (!emailOk || !passwordOk) {
    tries.set(ip, [...(tries.get(ip) ?? []), Date.now()]);
    await log("ADMIN_LOGIN_FAILED");
    return NextResponse.json({ error: "Wrong email or password." }, { status: 401 });
  }

  tries.delete(ip);
  await log("ADMIN_LOGIN");
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, createSignedAdminToken(email), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  return res;
}
