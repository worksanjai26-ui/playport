import type { CommunityComment } from "@/types";

/** A comment is popular once this many other people like it. */
export const POPULAR_LIKES = 5;
/** How many popular comments come first. */
const POPULAR_MAX = 3;

/** Your own like isn't counted here, so the list never moves under your finger when you tap a heart. */
const othersLikes = (c: CommunityComment) => (c.likes_count ?? 0) - (c.liked_by_me ? 1 : 0);

/** One list: the few most liked comments first, then the rest from newest to oldest. */
export function orderComments(comments: CommunityComment[]): CommunityComment[] {
  const ids = new Set(comments.map((c) => c.id));
  const top = comments.filter((c) => !c.parent_id || !ids.has(c.parent_id));
  const newest = [...top].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const popular = newest
    .filter((c) => othersLikes(c) >= POPULAR_LIKES)
    .sort((a, b) => othersLikes(b) - othersLikes(a))
    .slice(0, POPULAR_MAX);
  return [...popular, ...newest.filter((c) => !popular.includes(c))];
}

/** Replies read like a conversation: oldest first. */
export function repliesTo(comments: CommunityComment[], id: string): CommunityComment[] {
  return comments.filter((c) => c.parent_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at));
}

/** Without a comment and the replies under it. */
export function withoutComment(comments: CommunityComment[], id: string): CommunityComment[] {
  return comments.filter((c) => c.id !== id && c.parent_id !== id);
}

/** "Now", "5m", "2h", "3d", "4w", then "1y". */
export function shortAgo(iso: string, now: number): string {
  const mins = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (!(mins >= 1)) return "Now";
  if (mins < 60) return `${mins}m`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h`;
  if (mins < 10_080) return `${Math.floor(mins / 1440)}d`;
  if (mins < 525_600) return `${Math.floor(mins / 10_080)}w`;
  return `${Math.floor(mins / 525_600)}y`;
}
