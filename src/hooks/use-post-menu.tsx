"use client";

import { useState } from "react";
import { Bookmark, BookmarkX, Heart, HeartOff, Share } from "lucide-react";
import { ContentMenu } from "@/components/customer/content-menu";
import type { CommentActions } from "@/hooks/use-comment-actions";
import type { CommunityPost } from "@/types";

/** The menu for holding a post, shared by the Community feed and the profile viewer. */
export function usePostMenu({
  posts,
  actions,
  onLike,
  onSave,
  onShare,
  onNote,
}: {
  posts: CommunityPost[];
  actions: CommentActions;
  onLike: (id: string) => void;
  onSave: (id: string) => void;
  onShare: (post: CommunityPost) => void;
  onNote: (text: string) => void;
}) {
  const [held, setHeld] = useState<CommunityPost | null>(null);
  const [open, setOpen] = useState(false);
  // The latest version, so Like and Save show the right word.
  const post = held && (posts.find((p) => p.id === held.id) ?? held);

  return {
    openMenu(p: CommunityPost) {
      setHeld(p);
      setOpen(true);
    },
    menu: (
      <ContentMenu
        target={
          post && {
            title: "Post",
            preview: post.caption,
            authorName: post.author_name,
            mine: Boolean(post.mine),
            actions: [
              { icon: post.liked_by_me ? HeartOff : Heart, label: post.liked_by_me ? "Unlike" : "Like", onClick: () => onLike(post.id) },
              { icon: post.saved_by_me ? BookmarkX : Bookmark, label: post.saved_by_me ? "Remove from saved" : "Save", onClick: () => onSave(post.id) },
              { icon: Share, label: "Share", onClick: () => onShare(post) },
            ],
          }
        }
        open={open}
        onClose={() => setOpen(false)}
        onReport={async (reason) => {
          if (!post) return;
          await actions.report("POST", post.id, reason);
          onNote("Report sent. Our team will look at it.");
        }}
        onBlock={async () => {
          if (!post) return;
          await actions.block(post);
          onNote(`${post.author_name} is blocked`);
        }}
      />
    ),
  };
}
