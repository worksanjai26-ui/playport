import { afterEach, describe, expect, it, vi } from "vitest";
import { dropDraft, findDraft, keepDraft } from "./comment-drafts";

describe("unsent comments", () => {
  afterEach(() => {
    vi.useRealTimers();
    dropDraft("p1");
  });

  it("are kept for 15 seconds after leaving", () => {
    vi.useFakeTimers();
    keepDraft("p1", { text: "Nice goal", replyTo: null });
    vi.advanceTimersByTime(15_000);
    expect(findDraft("p1")?.text).toBe("Nice goal");
    vi.advanceTimersByTime(1);
    expect(findDraft("p1")).toBeNull();
  });

  it("stay with their own post, and an empty one is forgotten", () => {
    keepDraft("p1", { text: "Nice goal", replyTo: null });
    expect(findDraft("p2")).toBeNull();
    keepDraft("p1", { text: "  ", replyTo: null });
    expect(findDraft("p1")).toBeNull();
  });
});
