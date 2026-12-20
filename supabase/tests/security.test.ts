/**
 * Database security tests for migration 0004.
 *
 * These talk to a REAL Supabase project, so they are skipped unless
 * RUN_DB_TESTS=true. Use a development/staging project, never production:
 * the suite creates (and afterwards deletes) three throwaway users.
 *
 *   RUN_DB_TESTS=true npm run test:db
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and
 * SUPABASE_SERVICE_ROLE_KEY in the environment (.env.local is not loaded by
 * vitest, so export them or use `npx dotenv -e .env.local -- ...`).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const enabled = process.env.RUN_DB_TESTS === "true";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

const PASSWORD = "Test-only-Passw0rd!" + Math.random().toString(36).slice(2, 8);
const RUN = Date.now().toString(36);

interface TestUser {
  id: string;
  email: string;
  client: SupabaseClient;
}

const FAKE_UUID = "00000000-0000-4000-8000-000000000001";

describe.skipIf(!enabled)("0004 security fixes (live database)", () => {
  let admin: SupabaseClient;
  let anon: SupabaseClient;
  let alice: TestUser;
  let bob: TestUser;
  let carol: TestUser;
  let conversationId: string;
  const created: string[] = [];

  async function makeUser(name: string): Promise<TestUser> {
    const email = `pp-test-${name}-${RUN}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: `Test ${name}` },
    });
    if (error || !data.user) throw new Error(`createUser ${name}: ${error?.message}`);
    created.push(data.user.id);

    const client = createClient(url, anonKey, { auth: { persistSession: false } });
    const { error: signInError } = await client.auth.signInWithPassword({
      email,
      password: PASSWORD,
    });
    if (signInError) throw new Error(`signIn ${name}: ${signInError.message}`);
    return { id: data.user.id, email, client };
  }

  beforeAll(async () => {
    admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    anon = createClient(url, anonKey, { auth: { persistSession: false } });
    alice = await makeUser("alice");
    bob = await makeUser("bob");
    carol = await makeUser("carol");

    // Private chat between Bob and Carol. Alice is NOT part of it.
    const { data: conv, error } = await admin
      .from("conversations")
      .insert({ kind: "DIRECT" })
      .select("id")
      .single();
    if (error || !conv) throw new Error(`conversation: ${error?.message}`);
    conversationId = conv.id;
    await admin.from("conversation_participants").insert([
      { conversation_id: conversationId, user_id: bob.id },
      { conversation_id: conversationId, user_id: carol.id },
    ]);
    const sent = await bob.client
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: bob.id, body: "secret plan" });
    expect(sent.error).toBeNull();
  }, 60_000);

  afterAll(async () => {
    if (!admin) return;
    await admin.from("conversations").delete().eq("id", conversationId);
    for (const id of created) await admin.auth.admin.deleteUser(id);
  }, 60_000);

  describe("booking and payment functions", () => {
    it("rejects anonymous callers", async () => {
      const { error } = await anon.rpc("create_booking_with_hold", {
        p_venue_id: FAKE_UUID,
        p_resource_id: FAKE_UUID,
        p_pricing_rule_id: FAKE_UUID,
        p_start_at: new Date(Date.now() + 86_400_000).toISOString(),
        p_end_at: new Date(Date.now() + 90_000_000).toISOString(),
        p_participant_count: 2,
        p_idempotency_key: "anon-attempt-0001",
      });
      expect(error).not.toBeNull();
      expect(error?.message).toMatch(/permission denied|not found|Authentication/i);

      const pay = await anon.rpc("confirm_test_booking_payment", {
        p_booking_id: FAKE_UUID,
        p_simulate_success: true,
      });
      expect(pay.error).not.toBeNull();
    });

    it("no longer accepts a caller-supplied customer id", async () => {
      const { error } = await alice.client.rpc("create_booking_with_hold", {
        p_customer_id: bob.id,
        p_venue_id: FAKE_UUID,
        p_resource_id: FAKE_UUID,
        p_pricing_rule_id: FAKE_UUID,
        p_start_at: new Date(Date.now() + 86_400_000).toISOString(),
        p_end_at: new Date(Date.now() + 90_000_000).toISOString(),
        p_participant_count: 2,
        p_idempotency_key: "impersonation-0001",
      });
      // PostgREST cannot find a function with that argument list at all.
      expect(error).not.toBeNull();
    });

    it("signed-in users reach the real checks (and fail on unknown venue)", async () => {
      const { error } = await alice.client.rpc("create_booking_with_hold", {
        p_venue_id: FAKE_UUID,
        p_resource_id: FAKE_UUID,
        p_pricing_rule_id: FAKE_UUID,
        p_start_at: new Date(Date.now() + 86_400_000).toISOString(),
        p_end_at: new Date(Date.now() + 90_000_000).toISOString(),
        p_participant_count: 2,
        p_idempotency_key: "alice-real-check-0001",
      });
      expect(error?.message).toMatch(/Selected resource is unavailable/i);
    });

    it("rejects invalid input before touching data", async () => {
      const { error } = await alice.client.rpc("create_booking_with_hold", {
        p_venue_id: FAKE_UUID,
        p_resource_id: FAKE_UUID,
        p_pricing_rule_id: FAKE_UUID,
        p_start_at: new Date(Date.now() + 90_000_000).toISOString(),
        p_end_at: new Date(Date.now() + 86_400_000).toISOString(), // before start
        p_participant_count: 2,
        p_idempotency_key: "alice-bad-range-0001",
      });
      expect(error?.message).toMatch(/end must be after/i);
    });

    it("cannot pay someone else's (or a missing) booking", async () => {
      const { error } = await alice.client.rpc("confirm_test_booking_payment", {
        p_booking_id: FAKE_UUID,
        p_simulate_success: true,
      });
      expect(error?.message).toMatch(/Booking not found/i);
    });

    it("cannot call the internal hold-release housekeeping function", async () => {
      const { error } = await alice.client.rpc("release_expired_booking_holds");
      expect(error).not.toBeNull();
    });
  });

  describe("messaging isolation", () => {
    it("a non-participant reads no messages", async () => {
      const { data, error } = await alice.client
        .from("messages")
        .select("id, body")
        .eq("conversation_id", conversationId);
      expect(error).toBeNull();
      expect(data).toEqual([]);
    });

    it("a participant of a DIFFERENT chat still cannot read this one", async () => {
      // Alice gets her own chat with Bob; the old always-true policy would
      // have let her read every conversation's messages after that.
      const { data: own } = await alice.client.rpc("start_direct_conversation", {
        p_other_user_id: bob.id,
      });
      expect(own).toBeTruthy();

      const { data } = await alice.client
        .from("messages")
        .select("id")
        .eq("conversation_id", conversationId);
      expect(data).toEqual([]);
    });

    it("cannot add herself to someone else's conversation", async () => {
      const { error } = await alice.client
        .from("conversation_participants")
        .insert({ conversation_id: conversationId, user_id: alice.id });
      expect(error).not.toBeNull();
    });

    it("cannot post into a conversation she is not in", async () => {
      const { error } = await alice.client
        .from("messages")
        .insert({ conversation_id: conversationId, sender_id: alice.id, body: "hi" });
      expect(error).not.toBeNull();
    });

    it("cannot create a conversation directly", async () => {
      const { error } = await alice.client.from("conversations").insert({ kind: "DIRECT" });
      expect(error).not.toBeNull();
    });

    it("participants can read and send, and unread counts update", async () => {
      const { data } = await carol.client
        .from("messages")
        .select("body")
        .eq("conversation_id", conversationId);
      expect(data?.map((m) => m.body)).toContain("secret plan");

      const { data: part } = await carol.client
        .from("conversation_participants")
        .select("unread_count")
        .eq("conversation_id", conversationId)
        .eq("user_id", carol.id)
        .single();
      expect(part?.unread_count).toBeGreaterThanOrEqual(1);
    });

    it("cannot move her participant row into another conversation", async () => {
      const { data: mine } = await alice.client.rpc("start_direct_conversation", {
        p_other_user_id: carol.id,
      });
      const { error } = await alice.client
        .from("conversation_participants")
        .update({ conversation_id: conversationId })
        .eq("conversation_id", mine as string)
        .eq("user_id", alice.id);
      expect(error).not.toBeNull();
    });
  });

  describe("profile columns", () => {
    it("cannot change her own account_status", async () => {
      const { error } = await alice.client
        .from("users")
        .update({ account_status: "ACTIVE" })
        .eq("id", alice.id);
      expect(error).not.toBeNull();
    });

    it("cannot change her own email", async () => {
      const { error } = await alice.client
        .from("users")
        .update({ email: "someone-else@example.com" })
        .eq("id", alice.id);
      expect(error).not.toBeNull();
    });

    it("can still edit safe fields on her own row", async () => {
      const { error } = await alice.client
        .from("users")
        .update({ bio: "Weekend striker" })
        .eq("id", alice.id);
      expect(error).toBeNull();
    });

    it("cannot edit another user's profile", async () => {
      await alice.client.from("users").update({ bio: "hacked" }).eq("id", bob.id);
      const { data } = await admin.from("users").select("bio").eq("id", bob.id).single();
      expect(data?.bio).not.toBe("hacked");
    });

    it("cannot grant herself the ADMIN role", async () => {
      const { error } = await alice.client
        .from("user_roles")
        .insert({ user_id: alice.id, role: "ADMIN" });
      expect(error).not.toBeNull();
      const { data } = await admin
        .from("user_roles")
        .select("role")
        .eq("user_id", alice.id);
      expect(data?.map((r) => r.role)).not.toContain("ADMIN");
    });
  });
});
