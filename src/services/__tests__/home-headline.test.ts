import { describe, expect, it } from "vitest";
import { homeHeadline } from "@/lib/home-headline";
import { lastSeenText } from "@/lib/last-seen";

const at = (ist: string) => homeHeadline(new Date(`2026-12-30T${ist}:00+05:30`));

describe("homeHeadline", () => {
  it("shows the nearest hour in Chennai", () => {
    expect(at("08:15")).toBe("Turn your 8\u00a0AM\ninto a game");
    expect(at("17:30")).toBe("Turn your 6\u00a0PM\ninto a game");
    expect(at("00:29")).toBe("Turn your 12\u00a0AM\ninto a game");
    expect(at("00:59")).toBe("Turn your 1\u00a0AM\ninto a game");
    expect(at("23:40")).toBe("Turn your 12\u00a0AM\ninto a game");
  });
});

describe("lastSeenText", () => {
  const now = new Date("2026-12-31T10:00:00+05:30").getTime();
  const seen = (iso: string) => lastSeenText({ last_seen_at: iso }, now);
  it("says when someone was last here", () => {
    expect(lastSeenText({ is_online: true, last_seen_at: null }, now)).toBe("Active now");
    expect(seen("2026-12-31T00:10:00+05:30")).toMatch(/^Last seen today at 12:10/);
    expect(seen("2026-12-30T21:41:00+05:30")).toMatch(/^Last seen yesterday at 9:41/);
    expect(seen("2026-12-18T21:41:00+05:30")).toBe("Last seen 18 Dec");
  });
  it("says nothing when it isn't known or is hidden", () => {
    expect(lastSeenText({ is_online: false, last_seen_at: null }, now)).toBeNull();
  });
});
