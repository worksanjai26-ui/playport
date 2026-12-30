import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ edges: [] as { follower: string; following: string }[] }));
vi.mock("@/lib/portal-auth", () => ({
  readPortalAccountsAsync: async () => [
    { id: "me", username: "me.plays", fullName: "Me", status: "ACTIVE" },
    { id: "friend", username: "friend", fullName: "Friend", status: "ACTIVE" },
  ],
}));
vi.mock("@/lib/local-follows", () => ({ readLocalFollows: () => mocks.edges }));
vi.mock("@/lib/supabase/config", () => ({ isSupabaseConfigured: () => false }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminSupabaseClient: () => null }));
vi.mock("@/lib/supabase/server", () => ({ createServerSupabaseClient: async () => null }));

import { SAMPLE_SOCIAL_PROFILES } from "@/lib/social-sample-data";
import { getFollowCounts, getFollowLists } from "@/services/follow.service";

describe("follow lists", () => {
  beforeEach(() => {
    mocks.edges = [];
  });

  it("starts empty for a new account", async () => {
    expect(await getFollowLists("me.plays", "me")).toEqual({ followers: [], following: [], hidden: false });
  });

  it("shows a follow on both sides and marks who you follow", async () => {
    mocks.edges = [{ follower: "me", following: "friend" }];
    const mine = await getFollowLists("me.plays", "me");
    expect(mine?.following).toMatchObject([{ username: "friend", is_following: true, is_me: false }]);
    const theirs = await getFollowLists("@Friend", "me");
    expect(theirs?.followers).toMatchObject([{ username: "me.plays", is_me: true }]);
  });

  it("counts exactly the people in the lists", async () => {
    const arjun = SAMPLE_SOCIAL_PROFILES.find((p) => p.username === "arjun.striker")!;
    const lists = (await getFollowLists(arjun.username, "me"))!;
    expect(lists.followers.length).toBeGreaterThan(0);
    expect(await getFollowCounts(arjun.id)).toEqual({
      followers: lists.followers.length,
      following: lists.following.length,
    });
  });

  it("answers null for a username nobody has", async () => {
    expect(await getFollowLists("nobody.here", "me")).toBeNull();
  });
});
