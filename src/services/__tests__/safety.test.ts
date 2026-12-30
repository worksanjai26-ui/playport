import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// Everything these routes save goes to an empty folder, never the project's own files.
const { dir, who } = vi.hoisted(() => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const made = require("node:fs").mkdtempSync(require("node:path").join(require("node:os").tmpdir(), "pp-safety-"));
  process.cwd = () => made;
  return { dir: made as string, who: { user: null as null | { userId: string }, admin: false } };
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/config", async (real) => ({ ...(await real<object>()), isSupabaseConfigured: () => false }));
vi.mock("@/services/auth.service", () => ({
  getAuthenticatedUser: async () => who.user && { ...who.user, fullName: "Test", email: "t@example.com", roles: ["CUSTOMER"] },
  getAdminSession: async () => (who.admin ? { email: "admin@example.com", userId: "admin", fullName: "Admin" } : null),
}));

import { POST as communityPost } from "@/app/api/community/route";
import { POST as adminPost } from "@/app/api/admin/reported/route";
import { getCommunityFeed } from "@/services/social.service";
import { getBlockedPeople, getOpenReports } from "@/services/safety.service";

const send = async (route: (r: Request) => Promise<Response>, body: object) => {
  const res = await route(new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body) }));
  return { status: res.status, data: await res.json() };
};
const as = (userId: string) => (who.user = { userId });
const feed = async (userId: string) => (await getCommunityFeed({ userId })).posts;

beforeEach(() => {
  who.admin = false;
  fs.rmSync(path.join(dir, ".playport-portal-safety.json"), { force: true });
  fs.rmSync(path.join(dir, ".playport-portal-comments.json"), { force: true });
});
afterAll(() => {
  if (dir.startsWith(os.tmpdir())) fs.rmSync(dir, { recursive: true, force: true });
});

describe("reports", () => {
  it("counts one person once, and refuses made-up reasons, missing posts and your own", async () => {
    as("asha");
    const report = { action: "REPORT", type: "COMMENT", id: "cmt-1", reason: "Spam or scam" };
    expect((await send(communityPost, report)).status).toBe(200);
    expect((await send(communityPost, report)).status).toBe(200);
    expect((await send(communityPost, { ...report, reason: "I made this up" })).status).toBe(400);
    expect((await send(communityPost, { ...report, id: "nope" })).status).toBe(404);
    as("user-rohan");
    expect((await send(communityPost, report)).status).toBe(400);
    const open = await getOpenReports();
    expect(open.map((r) => [r.id, r.count])).toEqual([["cmt-1", 1]]);
  });

  it("only an admin can remove, and it's gone for everyone", async () => {
    as("asha");
    await send(communityPost, { action: "REPORT", type: "COMMENT", id: "cmt-1", reason: "Spam or scam" });
    await send(communityPost, { action: "REPORT", type: "POST", id: "post-photo-2", reason: "Fake account" });
    expect((await send(adminPost, { type: "COMMENT", id: "cmt-1", remove: true })).status).toBe(401);
    who.admin = true;
    expect((await send(adminPost, { type: "COMMENT", id: "cmt-1", remove: true })).status).toBe(200);
    expect((await send(adminPost, { type: "POST", id: "post-photo-2", remove: false })).status).toBe(200);
    expect((await send(adminPost, { type: "COMMENT", id: "cmt-1", remove: true })).status).toBe(404);
    expect(await getOpenReports()).toEqual([]);
    const posts = await feed("someone-else");
    expect(posts.flatMap((p) => p.comments).some((c) => c.id === "cmt-1")).toBe(false);
    expect(posts.some((p) => p.id === "post-photo-2")).toBe(true);
  });
});

describe("blocking", () => {
  it("hides them from you only, and unblocking brings them back", async () => {
    as("asha");
    expect((await send(communityPost, { action: "BLOCK", username: "Rohan.GG", active: true })).status).toBe(200);
    const wrote = async (id: string) => (await feed(id)).some((p) => p.author_id === "user-rohan" || p.comments.some((c) => c.author_id === "user-rohan"));
    expect(await wrote("asha")).toBe(false);
    expect(await wrote("someone-else")).toBe(true);
    expect((await getBlockedPeople("asha")).map((p) => p.username)).toEqual(["rohan.gg"]);
    await send(communityPost, { action: "BLOCK", userId: "user-rohan", active: false });
    expect(await wrote("asha")).toBe(true);
  });

  it("stops them commenting on your posts", async () => {
    as("user-arjun");
    // Only people with a profile can be blocked, so block someone from the sample list.
    await send(communityPost, { action: "BLOCK", userId: "user-meera", active: true });
    as("user-meera");
    expect((await send(communityPost, { action: "COMMENT", postId: "post-photo-1", body: "hi" })).status).toBe(403);
    expect((await send(communityPost, { action: "COMMENT", postId: "post-photo-4", body: "hi" })).status).not.toBe(403);
  });
});

describe("deleting comments", () => {
  it("works for the writer and the post's owner, and nobody else", async () => {
    as("asha");
    const { data } = await send(communityPost, { action: "COMMENT", postId: "post-photo-1", body: "Nice game" });
    const commentId = data.comment.id;
    as("user-meera");
    expect((await send(communityPost, { action: "DELETE_COMMENT", commentId })).status).toBe(403);
    as("user-arjun");
    const mine = (await feed("user-arjun")).find((p) => p.id === "post-photo-1");
    expect(mine?.mine).toBe(true);
    expect(mine?.comments.find((c) => c.id === commentId)).toMatchObject({ mine: false, can_delete: true });
    expect((await send(communityPost, { action: "DELETE_COMMENT", commentId })).status).toBe(200);
    expect((await feed("asha")).flatMap((p) => p.comments).some((c) => c.id === commentId)).toBe(false);
  });
});
