import type { CommunityComment } from "@/types";

/** How long an unsent comment waits for you after you leave the comments. */
const KEEP_MS = 15_000;

export interface CommentDraft {
  text: string;
  replyTo: CommunityComment | null;
}

const drafts = new Map<string, CommentDraft & { leftAt: number }>();

export function keepDraft(postId: string, draft: CommentDraft) {
  if (draft.text.trim()) drafts.set(postId, { ...draft, leftAt: Date.now() });
  else drafts.delete(postId);
}

export function dropDraft(postId: string) {
  drafts.delete(postId);
}

/** What was being written on this post, if you left it less than 15 seconds ago. */
export function findDraft(postId: string): CommentDraft | null {
  const draft = drafts.get(postId);
  return draft && Date.now() - draft.leftAt <= KEEP_MS ? draft : null;
}
