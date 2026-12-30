import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => false }));
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined), getAll: () => [] }) }));

import { NextRequest } from "next/server";
import { POST as login } from "@/app/api/admin/login/route";
import { ADMIN_COOKIE_NAME, createSignedAdminToken } from "@/lib/admin-auth";
import { proxy } from "@/proxy";
import { getAdminSession } from "@/services/auth.service";

const PASSWORD = crypto.randomBytes(12).toString("hex");
let ip = 0;
const signIn = (email: string, password: string, from = `10.0.0.${++ip}`) =>
  login(new Request("http://x/api/admin/login", { method: "POST", headers: { "x-forwarded-for": from }, body: JSON.stringify({ email, password }) }));
const go = (path: string, method = "GET") => proxy(new NextRequest(`http://x${path}`, { method }));

beforeEach(() => {
  jar.clear();
  const salt = crypto.randomBytes(8).toString("hex");
  vi.stubEnv("ADMIN_SITE", "1");
  vi.stubEnv("ADMIN_ALLOWLIST_EMAILS", "boss@example.com,second@example.com");
  vi.stubEnv("ADMIN_LOCAL_PASSWORD_HASH", `${salt}:${crypto.scryptSync(PASSWORD, salt, 64).toString("hex")}`);
  vi.stubEnv("ADMIN_SESSION_SECRET", crypto.randomBytes(32).toString("hex"));
});

describe("admin link sign-in", () => {
  it("lets in only the one account", async () => {
    expect((await signIn("Boss@Example.com ", PASSWORD)).status).toBe(200);
    expect((await signIn("boss@example.com", "wrong")).status).toBe(401);
    expect((await signIn("second@example.com", PASSWORD)).status).toBe(401);
    expect((await signIn("", "")).status).toBe(401);
  });
  it("stops guessing after 5 wrong tries, even with the right password", async () => {
    for (let i = 0; i < 5; i++) expect((await signIn("boss@example.com", "no", "9.9.9.9")).status).toBe(401);
    expect((await signIn("boss@example.com", PASSWORD, "9.9.9.9")).status).toBe(429);
  });
  it("trusts only its own signed cookie", async () => {
    expect(await getAdminSession()).toBeNull();
    jar.set(ADMIN_COOKIE_NAME, createSignedAdminToken("second@example.com"));
    expect(await getAdminSession()).toBeNull();
    const good = createSignedAdminToken("boss@example.com");
    jar.set(ADMIN_COOKIE_NAME, good);
    expect((await getAdminSession())?.email).toBe("boss@example.com");
    jar.set(ADMIN_COOKIE_NAME, `${good.slice(0, -3)}abc`);
    expect(await getAdminSession()).toBeNull();
  });
  it("stays shut until it is set up, and doesn't exist on the normal site", async () => {
    vi.stubEnv("ADMIN_SESSION_SECRET", "");
    expect((await signIn("boss@example.com", PASSWORD)).status).toBe(503);
    vi.stubEnv("ADMIN_SITE", "");
    expect((await signIn("boss@example.com", PASSWORD)).status).toBe(404);
  });
});

describe("admin link pages", () => {
  it("switches off everything that isn't admin", () => {
    for (const p of ["/register", "/explore", "/owner/dashboard", "/community", "/administrator"]) expect(go(p).headers.get("location")).toBe("http://x/login");
    for (const p of ["/api/auth/register", "/api/auth/portal-login", "/api/account", "/api/bookings", "/api/adminx"]) expect(go(p, "POST").status).toBe(404);
    expect(go("/").headers.get("location")).toBe("http://x/admin/dashboard");
    expect(go("/admin/users").headers.get("x-middleware-next")).toBe("1");
    expect(go("/login").headers.get("x-middleware-rewrite")).toBe("http://x/admin-login");
  });
  it("leaves the normal site alone", () => {
    vi.stubEnv("ADMIN_SITE", "");
    expect(go("/register").headers.get("x-middleware-next")).toBe("1");
    expect(go("/register").headers.get("x-robots-tag")).toBeNull();
  });
});
