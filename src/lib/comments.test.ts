import { describe, expect, it } from "vitest";
import { orderComments, repliesTo, shortAgo, withoutComment } from "@/lib/comments";
import type { CommunityComment } from "@/types";

const c = (id: string, minute: number, more: Partial<CommunityComment> = {}): CommunityComment => ({
  id,
  post_id: "p",
  author_id: "a",
  author_name: "A",
  author_username: "a",
  author_avatar: "/a.jpg",
  body: id,
  created_at: `2026-12-31T10:${String(minute).padStart(2, "0")}:00Z`,
  ...more,
});
const ids = (list: CommunityComment[]) => list.map((x) => x.id);

describe("comment order", () => {
  it("puts the most liked first, then newest to oldest", () => {
    const list = [c("old", 1), c("liked", 2, { likes_count: 9 }), c("best", 3, { likes_count: 40 }), c("new", 9)];
    expect(ids(orderComments(list))).toEqual(["best", "liked", "new", "old"]);
  });
  it("doesn't call a few likes popular", () => {
    expect(ids(orderComments([c("a", 1, { likes_count: 4 }), c("b", 2)]))).toEqual(["b", "a"]);
  });
  it("doesn't move a comment when you like it", () => {
    expect(ids(orderComments([c("a", 1, { likes_count: 5, liked_by_me: true }), c("b", 2)]))).toEqual(["b", "a"]);
  });
  it("keeps replies out of the main list, oldest first", () => {
    const list = [c("top", 1), c("r2", 5, { parent_id: "top" }), c("r1", 3, { parent_id: "top" })];
    expect(ids(orderComments(list))).toEqual(["top"]);
    expect(ids(repliesTo(list, "top"))).toEqual(["r1", "r2"]);
    expect(withoutComment(list, "top")).toEqual([]);
  });
  it("writes short times", () => {
    const now = Date.parse("2026-12-31T10:00:00Z");
    expect(["2026-12-31T10:00:30Z", "2026-12-31T09:55:00Z", "2026-12-31T08:00:00Z", "2026-12-28T10:00:00Z"].map((t) => shortAgo(t, now))).toEqual(["Now", "5m", "2h", "3d"]);
  });
});
