import { describe, expect, it } from "vitest";
import { groupReports, hideContent, type ReportRow } from "@/lib/safety";
import type { CommunityPost } from "@/types";

const comment = (id: string, author_id: string, parent_id: string | null = null) => ({ id, author_id, parent_id });
const posts = [
  { id: "p1", author_id: "ana", comments: [comment("c1", "bo"), comment("c2", "ana", "c1"), comment("c3", "cy")] },
  { id: "p2", author_id: "bo", comments: [] },
] as unknown as CommunityPost[];

describe("hiding content", () => {
  it("hides a blocked person's posts and comments, with the replies under them", () => {
    const shown = hideContent(posts, ["bo"]);
    expect(shown.map((p) => p.id)).toEqual(["p1"]);
    expect(shown[0].comments.map((c) => c.id)).toEqual(["c3"]);
    expect(shown[0].comments_count).toBe(1);
  });
  it("hides what an admin removed", () => {
    expect(hideContent(posts, [], ["p1"]).map((p) => p.id)).toEqual(["p2"]);
  });
  it("changes nothing when nobody is blocked", () => {
    expect(hideContent(posts, [])).toBe(posts);
  });
});

describe("reports", () => {
  const row = (reporter_id: string, target_id: string, reason: string, minute: number): ReportRow => ({
    reporter_id, type: "COMMENT", target_id, author_name: "Bo", body: "x", photo_url: null, reason, created_at: `2026-12-31T10:0${minute}:00Z`,
  });
  it("counts reports of one thing together, most reported first", () => {
    const items = groupReports([row("a", "c9", "Spam or scam", 5), row("a", "c1", "Something else", 1), row("b", "c1", "Spam or scam", 2), row("d", "c1", "Spam or scam", 3)]);
    expect(items.map((i) => [i.id, i.count])).toEqual([["c1", 3], ["c9", 1]]);
    expect(items[0].reasons[0]).toEqual({ reason: "Spam or scam", count: 2 });
    expect(items[0].last_at).toBe("2026-12-31T10:03:00Z");
  });
});
