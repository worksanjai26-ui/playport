import { afterEach, describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, readExplore, writeExplore } from "@/lib/explore-filters";
import {
  forgetMyChanges,
  noteBlock,
  noteComment,
  noteCommentGone,
  noteMark,
  noteSent,
  noteUnsent,
  withMyChats,
  withMyList,
  withMyPosts,
} from "@/lib/my-changes";
import type { ChatMessage, CommunityComment, CommunityPost, ConversationSummary } from "@/types";

const comment = (id: string, author = "asha") => ({ id, author_id: `u-${author}`, author_username: author, body: id, created_at: "2026-01-01" }) as CommunityComment;
const post = (id: string, more: Partial<CommunityPost> = {}) =>
  ({ id, author_id: "u-asha", author_username: "asha", likes_count: 5, liked_by_me: false, saved_by_me: false, comments: [], comments_count: 0, ...more }) as CommunityPost;
const message = (id: string) => ({ id, body: id, created_at: `2026-01-02T00:00:0${id.length}Z` }) as ChatMessage;
const chat = (id: string, more: Partial<ConversationSummary> = {}) =>
  ({ id, kind: "DIRECT", participant_username: id, unread_count: 0, last_message_preview: "", last_message_at: "2026-01-01", messages: [], ...more }) as unknown as ConversationSummary;
const preview = (m: ChatMessage) => m.body;

afterEach(forgetMyChanges);

describe("coming back to an older copy of a page", () => {
  it("keeps a like, and doesn't count it twice once the copy has it", () => {
    noteMark("LIKE", post("a"), true);
    expect(withMyPosts([post("a")])[0]).toMatchObject({ liked_by_me: true, likes_count: 6 });
    expect(withMyPosts([post("a", { liked_by_me: true, likes_count: 6 })])[0]).toMatchObject({ liked_by_me: true, likes_count: 6 });
  });

  it("updates the saved list both ways", () => {
    noteMark("SAVE", post("a", { saved_by_me: true }), false);
    noteMark("SAVE", post("b"), true);
    expect(withMyList([post("a", { saved_by_me: true }), post("c")], "SAVE").map((p) => p.id)).toEqual(["b", "c"]);
  });

  it("keeps new comments once and deleted ones gone", () => {
    noteComment("a", comment("new"));
    noteCommentGone("a", "old");
    const ids = (p: CommunityPost) => withMyPosts([p])[0].comments.map((c) => c.id);
    expect(ids(post("a", { comments: [comment("old")] }))).toEqual(["new"]);
    expect(ids(post("a", { comments: [comment("new")] }))).toEqual(["new"]);
  });

  it("hides someone you blocked and shows them again after", () => {
    noteBlock("asha", true);
    expect(withMyPosts([post("a")])).toHaveLength(0);
    noteBlock("asha", false);
    expect(withMyPosts([post("a")])).toHaveLength(1);
  });

  it("keeps sent messages, a chat you just started, and deletions", () => {
    noteSent(chat("ravi"), message("hi"));
    noteSent(chat("new-meera", { participant_username: "meera" }), message("yo"));
    const list = withMyChats([chat("ravi")], preview);
    expect(list.map((c) => c.id)).toEqual(["new-meera", "ravi"]);
    expect(list[1]).toMatchObject({ last_message_preview: "hi" });
    noteUnsent(chat("ravi"), "hi");
    expect(withMyChats([chat("ravi")], preview)[1].messages).toHaveLength(0);
  });
});

describe("Explore's address", () => {
  it("reads back what it wrote", () => {
    const filters = { ...DEFAULT_FILTERS, sport: "turf", maxPrice: 700, minRating: 4.5, mode: "INSTANT" as const };
    expect(readExplore(new URLSearchParams(writeExplore("nets", filters, "price_asc")))).toEqual({ query: "nets", filters, sort: "price_asc" });
    expect(writeExplore("", DEFAULT_FILTERS, "popular")).toBe("");
  });

  it("understands older links and ignores nonsense", () => {
    const { filters, sort } = readExplore(new URLSearchParams("category=badminton&price=abc&sort=huh"));
    expect(filters).toMatchObject({ sport: "badminton", maxPrice: DEFAULT_FILTERS.maxPrice });
    expect(sort).toBe("popular");
  });
});
