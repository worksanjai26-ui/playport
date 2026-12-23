"use client";

import { useRef, useState } from "react";
import { Squash } from "@/components/ui/squash";
import Image from "next/image";
import Link from "next/link";
import { VerifiedTick } from "@/components/ui/verified-tick";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Share,
  Send,
} from "lucide-react";
import type { CommunityPost as CommunityPostType } from "@/types";

interface CommunityPostProps {
  post: CommunityPostType;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, body: string) => Promise<void>;
  onShare: (post: CommunityPostType) => void;
}

export function CommunityPost({
  post,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onShare,
}: CommunityPostProps) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sparkle, setSparkle] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [clamped, setClamped] = useState(false);
  // Double-tap the photo to like (like Instagram, never unlikes).
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  function onPhotoTap(e: React.MouseEvent) {
    const now = e.timeStamp;
    if (now - lastTap.current < 320) {
      lastTap.current = 0;
      setBurst((n) => n + 1);
      if (!post.liked_by_me) {
        setSparkle((n) => n + 1);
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

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await onAddComment(post.id, trimmed);
      setCommentText("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article className="overflow-clip rounded-3xl border border-black/10 bg-white shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={`/community/users/${encodeURIComponent(post.author_username)}`}
            aria-label={`${post.author_username}'s profile`}
            className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-brand/30 bg-zinc-100"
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
          </div>
        </div>

        <span className="keep-light-palette shrink-0 rounded-full bg-black px-2.5 py-1 text-[10px] font-semibold text-white">
          {post.sport_category}
        </span>
      </div>

      {/* Photo (optional — text-only posts skip the image frame) */}
      {post.media_type === "IMAGE" && post.media_url && (
        <div data-post-photo className="mask-reveal-scroll relative aspect-[16/10] w-full select-none bg-zinc-100" onClick={onPhotoTap}>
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

          {burst > 0 && (
            <span key={burst} className="photo-like-burst" aria-hidden>
              <Heart className="h-20 w-20 fill-white text-white drop-shadow-lg" />
            </span>
          )}
        </div>
      )}

      {/* Actions & Caption */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                if (!post.liked_by_me) setSparkle((n) => n + 1);
                onToggleLike(post.id);
              }}
              aria-label={post.liked_by_me ? "Unlike moment" : "Like moment"}
              aria-pressed={Boolean(post.liked_by_me)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                post.liked_by_me
                  ? "bg-brand-tint text-black"
                  : "text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              <span className="relative inline-flex">
                <Squash active={Boolean(post.liked_by_me)}><Heart
                  className={`h-4 w-4 ${post.liked_by_me ? "fill-brand text-brand" : ""}`}
                /></Squash>
                {sparkle > 0 && post.liked_by_me && (
                  <span key={sparkle} className="like-sparkle" aria-hidden>
                    {Array.from({ length: 8 }, (_, i) => (
                      <i key={i} style={{ "--a": `${i * 45}deg` } as React.CSSProperties} />
                    ))}
                  </span>
                )}
              </span>
              <span className="tabular-nums">{post.likes_count}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowComments((v) => !v)}
              aria-label="Toggle comments"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="tabular-nums">{post.comments.length}</span>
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
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
              post.saved_by_me
                ? "bg-brand-tint text-black"
                : "text-zinc-700 hover:bg-zinc-100"
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${post.saved_by_me ? "fill-brand" : ""}`}
            />
          </button>
        </div>

        <p
          ref={measureCaption}
          className={`prose-width text-sm leading-relaxed text-black [overflow-wrap:anywhere] ${expanded ? "" : "line-clamp-2"}`}
        >
          <Link
            href={`/community/users/${encodeURIComponent(post.author_username)}`}
            className="font-bold mr-1.5 hover:text-black hover:underline"
          >
            @{post.author_username}
          </Link>
          {post.caption}
          {/* Hashtags sit inside the caption, so they fold into "more" too. */}
          {/* A real space before each tag lets the line wrap between tags. */}
          {post.hashtags.map((tag) => (
            <span key={tag}>
              {" "}
              <span className="font-semibold text-black">#{tag.replace(/^#/, "")}</span>
            </span>
          ))}
        </p>
        {(clamped || expanded) && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="-mt-1.5 text-sm font-medium text-zinc-500 hover:text-black cursor-pointer"
          >
            {expanded ? "less" : "more"}
          </button>
        )}

        {/* Expandable Comments */}
        {showComments && (
          <div className="mt-3 border-t border-black/5 pt-3 space-y-3">
            {post.comments.length === 0 ? (
              <p className="text-xs text-zinc-500">
                No comments yet. Start the sports conversation!
              </p>
            ) : (
              <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                {post.comments.map((cmt) => (
                  <div key={cmt.id} className="flex items-start gap-2.5 text-xs">
                    <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full bg-zinc-100">
                      <Image
                        src={cmt.author_avatar}
                        alt={cmt.author_name}
                        fill
                        sizes="24px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 rounded-xl bg-zinc-50 px-3 py-2">
                      <span className="font-bold text-black mr-1.5">
                        @{cmt.author_username}
                      </span>
                      <span className="text-zinc-700">{cmt.body}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={submitComment} className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="h-9 flex-1 rounded-xl border border-black/10 px-3 text-xs focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting || !commentText.trim()}
                aria-label="Send comment"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white disabled:opacity-40 cursor-pointer"
              >
                <Send className="optical-send h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
