import fs from "node:fs";
import path from "node:path";
import { withoutComment } from "@/lib/comments";
import type { CommunityComment, CommunityPost } from "@/types";

/** Comments and their likes, kept in a file while Supabase isn't set up (local testing). */
interface Store {
  comments: CommunityComment[];
  /** Comment id to the people who like it. */
  likes: Record<string, string[]>;
}

const COMMENTS_PATH = path.join(process.env.VERCEL ? "/tmp" : process.cwd(), ".playport-portal-comments.json");

function read(): Store {
  try {
    const s = JSON.parse(fs.readFileSync(COMMENTS_PATH, "utf8"));
    return { comments: Array.isArray(s.comments) ? s.comments : [], likes: s.likes ?? {} };
  } catch {
    return { comments: [], likes: {} };
  }
}

function write(store: Store) {
  try {
    fs.writeFileSync(COMMENTS_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // Read-only disk: the change still shows on screen.
  }
}

export function addLocalComment(comment: CommunityComment): CommunityComment {
  const store = read();
  // A reply to a reply joins the same thread.
  const parent = store.comments.find((c) => c.id === comment.parent_id);
  const saved = { ...comment, parent_id: parent?.parent_id ?? comment.parent_id ?? null };
  write({ ...store, comments: [...store.comments, saved] });
  return saved;
}

export const findLocalComment = (id: string) => read().comments.find((c) => c.id === id);

export function deleteLocalComment(id: string): void {
  const store = read();
  write({ ...store, comments: withoutComment(store.comments, id) });
}

export function setLocalCommentLike(id: string, userId: string, on: boolean): void {
  const store = read();
  const rest = (store.likes[id] ?? []).filter((u) => u !== userId);
  write({ ...store, likes: { ...store.likes, [id]: on ? [...rest, userId] : rest } });
}

/** Adds the saved comments and likes to the sample posts. */
export function withLocalComments(posts: CommunityPost[], userId?: string): CommunityPost[] {
  const { comments, likes } = read();
  return posts.map((p) => {
    const all = [...p.comments, ...comments.filter((c) => c.post_id === p.id)].map((c) => {
      const likedBy = likes[c.id] ?? [];
      return {
        ...c,
        likes_count: (c.likes_count ?? 0) + likedBy.length,
        liked_by_me: Boolean(userId && likedBy.includes(userId)),
        mine: Boolean(userId && c.author_id === userId),
        can_delete: Boolean(userId && (c.author_id === userId || p.author_id === userId)),
      };
    });
    return { ...p, mine: Boolean(userId && p.author_id === userId), comments: all, comments_count: all.length };
  });
}
