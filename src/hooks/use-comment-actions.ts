"use client";

import type { Dispatch, SetStateAction } from "react";
import { setBlocked } from "@/lib/blocked-chats";
import { withoutComment } from "@/lib/comments";
import { noteComment, noteCommentGone, noteCommentLike } from "@/lib/my-changes";
import { hideContent, type ReportTarget } from "@/lib/safety";
import type { CommunityComment, CommunityPost } from "@/types";

const OFFLINE = "Couldn't connect. Check your internet and try again.";

async function post(body: Record<string, unknown>): Promise<{ comment?: CommunityComment }> {
  const res = await fetch("/api/community", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) throw new Error(OFFLINE);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : "That didn't work. Try again.");
  return data;
}

export interface CommentActions {
  /** Saves it and returns the saved comment. Throws with a message to show. */
  add: (postId: string, body: string, parentId?: string) => Promise<CommunityComment>;
  like: (postId: string, comment: CommunityComment) => Promise<void>;
  remove: (postId: string, commentId: string) => Promise<void>;
  report: (type: ReportTarget, id: string, reason: string) => Promise<void>;
  /** Hides everything they wrote, here and in chats. */
  block: (person: { author_id: string; author_username: string }) => Promise<void>;
}

/** Write, like and delete comments, report, and block, on a list of posts kept in state. */
export function useCommentActions(setPosts: Dispatch<SetStateAction<CommunityPost[]>>): CommentActions {
  const change = (postId: string, fn: (c: CommunityComment[]) => CommunityComment[]) =>
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const comments = fn(p.comments);
        return { ...p, comments, comments_count: comments.length };
      })
    );
  const setLike = (postId: string, id: string, on: boolean) => {
    noteCommentLike(postId, id, on);
    change(postId, (list) =>
      list.map((c) =>
        c.id === id && Boolean(c.liked_by_me) !== on
          ? { ...c, liked_by_me: on, likes_count: Math.max(0, (c.likes_count ?? 0) + (on ? 1 : -1)) }
          : c
      )
    );
  };

  return {
    async add(postId, body, parentId) {
      const { comment } = await post({ action: "COMMENT", postId, body, parentId });
      if (!comment) throw new Error("That didn't work. Try again.");
      change(postId, (list) => [...list, comment]);
      noteComment(postId, comment);
      return comment;
    },
    async like(postId, comment) {
      const on = !comment.liked_by_me;
      setLike(postId, comment.id, on);
      try {
        await post({ action: "LIKE_COMMENT", commentId: comment.id, active: on });
      } catch (e) {
        setLike(postId, comment.id, !on);
        throw e;
      }
    },
    async remove(postId, commentId) {
      await post({ action: "DELETE_COMMENT", commentId });
      change(postId, (list) => withoutComment(list, commentId));
      noteCommentGone(postId, commentId);
    },
    async report(type, id, reason) {
      await post({ action: "REPORT", type, id, reason });
    },
    async block({ author_id, author_username }) {
      await post({ action: "BLOCK", userId: author_id, active: true });
      setBlocked(author_username.toLowerCase(), true);
      setPosts((prev) => hideContent(prev, [author_id]));
    },
  };
}
