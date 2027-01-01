"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { VerifiedTick } from "@/components/ui/verified-tick";
import {
  MessageCircle,
  MoreHorizontal,
  Share,
} from "lucide-react";
import { LikeBurst, LikeIcon, SaveIcon } from "@/components/ui/toggle-icon";
import type { CommentActions } from "@/hooks/use-comment-actions";
import { orderComments } from "@/lib/comments";
import type { CommunityPost as CommunityPostType } from "@/types";

/** The description and its hashtags, the same on the card and above the comments. */
export function PostCaption({ post }: { post: CommunityPostType }) {
  return (
    <>
      {post.caption}
      {/* A real space before each tag lets the line wrap between tags. */}
      {post.hashtags.map((tag) => (
        <span key={tag}>
          {" "}
          <span className="font-semibold text-black">#{tag.replace(/^#/, "")}</span>
        </span>
      ))}
    </>
  );
}

interface CommunityPostProps {
  post: CommunityPostType;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onLikeComment: CommentActions["like"];
  /** Opens this post's comments, or closes them when they're already open. */
  onToggleComments: (postId: string) => void;
  commentsOpen: boolean;
  /** The three dots. */
  onMenu: (post: CommunityPostType) => void;
  onShare: (post: CommunityPostType) => void;
}

export function CommunityPost({
  post,
  onToggleLike,
  onToggleSave,
  onLikeComment,
  onToggleComments,
  commentsOpen,
  onMenu,
  onShare,
}: CommunityPostProps) {
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  // Double-tap the photo to like (it never unlikes).
  const [burst, setBurst] = useState<{ id: number; x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  function onPhotoTap(e: React.MouseEvent) {
    const now = e.timeStamp;
    if (now - lastTap.current < 320) {
      lastTap.current = 0;
      const photo = e.currentTarget.getBoundingClientRect();
      // One heart at a time: a new one takes the last one's place.
      setBurst({ id: now, x: e.clientX - photo.left, y: e.clientY - photo.top });
      if (!post.liked_by_me) {
        onToggleLike(post.id);
      }
      return;
    }
    lastTap.current = now;
  }

  // Show "more" only when the caption is actually cut off at two lines.
  function measureCaption(el: HTMLParagraphElement | null) {
    if (!el || expanded) return;
    const cut = el.scrollHeight > el.clientHeight + 1;
    if (cut !== clamped) setClamped(cut);
  }

  const topComments = orderComments(post.comments).slice(0, 2);
  const commentCount = post.comments.length;
  const commentsLabel = commentCount === 0 ? "Write a comment" : commentCount === 1 ? "See 1 comment" : `See all ${commentCount} comments`;

  return (
    <article
      data-comments-post={post.id}
      className={`overflow-clip rounded-3xl border bg-white shadow-2xs transition-[border-color,box-shadow] duration-200 ${
        commentsOpen ? "border-black/10 lg:border-brand lg:ring-1 lg:ring-brand" : "border-black/10"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/community/users/${encodeURIComponent(post.author_username)}`}
            aria-label={`${post.author_username}'s profile`}
            className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-zinc-100"
          >
            <Image src={post.author_avatar} alt="" fill sizes="40px" className="object-cover" />
          </Link>
          <div className="min-w-0">
            <Link href={`/community/users/${encodeURIComponent(post.author_username)}`} className="flex items-center gap-1 hover:underline">
              <span className="truncate text-sm font-bold text-black">{post.author_username}</span>
              {post.author_verified && <VerifiedTick />}
            </Link>
            {/* Where it was played: the arena, not the player's home area. */}
            {post.venue_name && post.venue_slug && (
              <Link
                href={`/venues/${post.venue_slug}`}
                className="block truncate text-xs text-zinc-600 hover:text-black hover:underline"
              >
                {post.venue_name}
              </Link>
            )}
            {post.sport_category && <p className="truncate text-xs text-zinc-500">{post.sport_category}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onMenu(post)}
          aria-label={`More for ${post.author_username}'s post`}
          className="-mr-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-600 hover:text-black cursor-pointer"
        >
          <MoreHorizontal className="h-5 w-5" />
        </button>
      </div>

      {/* Photo (optional — text-only posts skip the image frame) */}
      {post.media_type === "IMAGE" && post.media_url && (
        <div data-post-photo className="relative aspect-square w-full select-none bg-zinc-100 [-webkit-touch-callout:none]" onContextMenu={(e) => e.preventDefault()} onClick={onPhotoTap}>
          <Image
            src={post.media_url}
            alt={post.caption}
            fill
            unoptimized={
              post.media_url.startsWith("blob:") ||
              post.media_url.startsWith("data:") ||
              post.media_url.startsWith("/api/")
            }
            sizes="(max-width: 768px) 100vw, 640px"
            className="object-cover"
          />

          {burst && <LikeBurst key={burst.id} x={burst.x} y={burst.y} onDone={() => setBurst(null)} />}
        </div>
      )}

      {/* Actions & Caption */}
      <div className="p-4 space-y-2.5">
        <p
          ref={measureCaption}
          data-card-caption
          className={`prose-width text-sm leading-relaxed text-black [overflow-wrap:anywhere] ${expanded ? "" : "line-clamp-2"}`}
        >
          {/* Hashtags sit inside the caption, so they fold into "more" too. */}
          <PostCaption post={post} />
        </p>
        {(clamped || expanded) && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="-mt-2.5 block text-sm font-medium text-zinc-500 hover:text-black cursor-pointer"
          >
            {expanded ? "less" : "more"}
          </button>
        )}

        {/* Pulled out by the buttons' own padding, so the heart and bookmark line up with the text. */}
        <div className="-mr-3 -ml-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              aria-label={post.liked_by_me ? "Unlike moment" : "Like moment"}
              aria-pressed={Boolean(post.liked_by_me)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold active:scale-100 cursor-pointer ${
                post.liked_by_me ? "text-black" : "text-zinc-700"
              }`}
            >
              <LikeIcon active={Boolean(post.liked_by_me)} className="h-5 w-5" />
              <span className="tabular-nums">{post.likes_count}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleComments(post.id)}
              aria-label={`Comments, ${commentCount}`}
              aria-expanded={commentsOpen}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="tabular-nums">{commentCount}</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(post)}
              aria-label="Share moment"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <Share className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(post.id)}
            aria-label="Save moment"
            aria-pressed={Boolean(post.saved_by_me)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-zinc-700 active:scale-100 cursor-pointer"
          >
            <SaveIcon active={Boolean(post.saved_by_me)} className="h-5 w-5" />
          </button>
        </div>

        {/* The two comments that come first, then a way to all of them. */}
        {topComments.length > 0 && (
          <ul data-card-comments className="space-y-2.5 border-t border-black/5 pt-3">
            {topComments.map((c) => (
              <li key={c.id} className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!commentsOpen) onToggleComments(post.id);
                  }}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left active:scale-100 cursor-pointer"
                >
                  <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-zinc-100">
                    <Image src={c.author_avatar} alt="" fill sizes="32px" className="object-cover" />
                  </span>
                  <span className="min-w-0 text-sm leading-snug">
                    <span className="block truncate text-[13px] font-bold text-black">{c.mine ? "You" : c.author_name}</span>
                    <span className="line-clamp-2 text-black [overflow-wrap:anywhere]">{c.body}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onLikeComment(post.id, c).catch(() => {})}
                  aria-pressed={Boolean(c.liked_by_me)}
                  aria-label={`Like this comment, ${c.likes_count ?? 0} likes`}
                  className={`-mr-1.5 flex h-11 min-w-11 shrink-0 items-center justify-end gap-1.5 pr-1.5 text-[13px] font-medium tabular-nums cursor-pointer ${
                    c.liked_by_me ? "text-brand" : "text-zinc-500 hover:text-black"
                  }`}
                >
                  {(c.likes_count ?? 0) > 0 && c.likes_count}
                  <LikeIcon active={Boolean(c.liked_by_me)} className="h-[18px] w-[18px]" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={() => onToggleComments(post.id)}
          className="flex h-11 w-full items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-black hover:bg-zinc-200 cursor-pointer"
        >
          {/* On phones the comments cover the card, so its label never changes. */}
          <span className={commentsOpen ? "lg:hidden" : undefined}>{commentsLabel}</span>
          {commentsOpen && <span className="max-lg:hidden">Close comments</span>}
        </button>
      </div>
    </article>
  );
}
