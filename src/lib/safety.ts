import type { CommunityPost } from "@/types";

export const REPORT_REASONS = ["Spam or scam", "Harassment or bullying", "Nudity or violence", "Fake account", "Something else"] as const;

export type ReportTarget = "POST" | "COMMENT";

/** One reported post or comment, with everyone's reports counted together. */
export interface ReportedItem {
  type: ReportTarget;
  id: string;
  author_name: string;
  body: string;
  photo_url: string | null;
  /** Each reason and how many people gave it, most common first. */
  reasons: { reason: string; count: number }[];
  count: number;
  last_at: string;
}

export interface ReportRow {
  reporter_id: string;
  type: ReportTarget;
  target_id: string;
  author_name: string;
  body: string;
  photo_url: string | null;
  reason: string;
  created_at: string;
}

/** The most reported first, then the latest. */
export function groupReports(rows: ReportRow[]): ReportedItem[] {
  const items = new Map<string, ReportedItem>();
  for (const r of rows) {
    const key = `${r.type}:${r.target_id}`;
    const item = items.get(key) ?? {
      type: r.type,
      id: r.target_id,
      author_name: r.author_name,
      body: r.body,
      photo_url: r.photo_url,
      reasons: [],
      count: 0,
      last_at: r.created_at,
    };
    const same = item.reasons.find((x) => x.reason === r.reason);
    if (same) same.count += 1;
    else item.reasons.push({ reason: r.reason, count: 1 });
    item.count += 1;
    if (r.created_at > item.last_at) item.last_at = r.created_at;
    items.set(key, item);
  }
  for (const item of items.values()) item.reasons.sort((a, b) => b.count - a.count);
  return [...items.values()].sort((a, b) => b.count - a.count || b.last_at.localeCompare(a.last_at));
}

/** Leaves out posts and comments (with the replies under them) by blocked people, or removed by an admin. */
export function hideContent(posts: CommunityPost[], blocked: Iterable<string>, removed: Iterable<string> = []): CommunityPost[] {
  const people = new Set(blocked);
  const gone = new Set(removed);
  if (people.size === 0 && gone.size === 0) return posts;
  return posts
    .filter((p) => !people.has(p.author_id) && !gone.has(p.id))
    .map((p) => {
      const hidden = new Set(p.comments.filter((c) => people.has(c.author_id) || gone.has(c.id)).map((c) => c.id));
      if (hidden.size === 0) return p;
      const comments = p.comments.filter((c) => !hidden.has(c.id) && !(c.parent_id && hidden.has(c.parent_id)));
      return { ...p, comments, comments_count: comments.length };
    });
}
