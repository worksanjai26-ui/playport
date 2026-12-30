"use client";

import { useSyncExternalStore } from "react";
import { myChanges, withMyList, withMyPosts, type Mark } from "@/lib/my-changes";
import type { CommunityPost } from "@/types";

/** The posts as they are now, with what you liked, saved or wrote since the page was loaded. */
export function useMyPosts(posts: CommunityPost[], list?: Mark): CommunityPost[] {
  const version = useSyncExternalStore(myChanges.subscribe, myChanges.version, () => 0);
  return latest(posts, list, version);
}

/** `version` is here so the list is worked out again when you change something. */
function latest(posts: CommunityPost[], list: Mark | undefined, version: number) {
  if (version === 0) return posts;
  return list ? withMyList(posts, list) : withMyPosts(posts);
}
