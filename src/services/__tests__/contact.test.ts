import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ configured: false, admin: null as unknown }));
vi.mock("@/lib/portal-auth", () => ({
  readPortalAccountsAsync: async () => [{ email: "Player@Example.com", phone: "+91 98400 11223" }],
}));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => mocks.configured }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminSupabaseClient: () => mocks.admin }));

import { isContactTaken } from "@/services/contact.service";

describe("isContactTaken", () => {
  beforeEach(() => {
    mocks.configured = false;
    mocks.admin = null;
  });

  it("finds a used email in any letter case", async () => {
    expect(await isContactTaken("email", " PLAYER@example.com ")).toBe(true);
    expect(await isContactTaken("email", "new@example.com")).toBe(false);
  });

  it("finds a used mobile number with or without +91 and spaces", async () => {
    expect(await isContactTaken("phone", "9840011223")).toBe(true);
    expect(await isContactTaken("phone", "+91 98400 11223")).toBe(true);
    expect(await isContactTaken("phone", "9840011224")).toBe(false);
  });

  it("asks Supabase when it is set up, and lets sign-up continue if it can't", async () => {
    mocks.configured = true;
    expect(await isContactTaken("email", "player@example.com")).toBe(false);
    const answer = (result: unknown) => ({
      from: () => ({ select: () => ({ eq: () => ({ limit: async () => result }) }) }),
    });
    mocks.admin = answer({ data: [{ id: "1" }], error: null });
    expect(await isContactTaken("phone", "9840011223")).toBe(true);
    mocks.admin = answer({ data: null, error: { message: "down" } });
    expect(await isContactTaken("phone", "9840011223")).toBe(false);
  });
});
