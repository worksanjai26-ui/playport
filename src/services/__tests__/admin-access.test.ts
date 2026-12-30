import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ session: null as { email: string } | null, users: null as object[] | null, selects: [] as string[] }));
vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock("@/components/admin/admin-console-client", () => ({ AdminConsoleClient: () => null }));
vi.mock("@/services/auth.service", () => ({ getAdminSession: async () => m.session }));
vi.mock("@/lib/admin-auth", () => ({ getAdminAllowlistEmails: async () => ({ primaryEmails: [], extraEmails: [], allEmails: [] }) }));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from: (table: string) => {
      const query = {
        select: (columns: string) => (m.selects.push(columns), query),
        is: () => query,
        order: () => query,
        limit: async () => ({ data: table === "users" ? m.users : [] }),
      };
      return query;
    },
  }),
}));

import { renderAdminSection } from "@/components/admin/render-admin-section";
import { getAdminSnapshot } from "@/services/admin.service";

beforeEach(() => {
  m.session = null;
  m.users = [];
  m.selects = [];
  vi.unstubAllEnvs();
});

describe("admin pages", () => {
  it("read nothing for someone who isn't signed in", async () => {
    await expect(renderAdminSection("users")).rejects.toThrow("redirect /login");
    expect(m.selects).toEqual([]);
  });
  it("show real people from the database", async () => {
    m.users = [{ id: "1", full_name: "Asha", email: "a@example.com", phone: null, account_status: "ACTIVE", created_at: "", user_roles: [{ role: "OWNER" }] }];
    const snapshot = await getAdminSnapshot();
    expect(snapshot.source).toBe("database");
    expect(snapshot.users.map((u) => [u.full_name, u.role])).toEqual([["Asha", "OWNER"]]);
    // user_roles points at users twice, so the link has to be named.
    expect(m.selects[0]).toContain("user_roles!user_id(role)");
  });
  it("show an error on the live site, never sample people, when the database can't be read", async () => {
    m.users = null;
    vi.stubEnv("NODE_ENV", "production");
    await expect(getAdminSnapshot()).rejects.toThrow("couldn't read the database");
  });
});
