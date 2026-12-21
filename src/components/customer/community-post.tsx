"use client";

import { useState } from "react";
import { Squash } from "@/components/ui/squash";
import Image from "next/image";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Share2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
    <article className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <Link
          href={`/community/users/${encodeURIComponent(post.author_username)}`}
          className="flex items-center gap-3 min-w-0 group"
        >
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-brand/30 bg-zinc-900">
            <Image
              src={post.author_avatar}
              alt={post.author_name}
              fill
              sizes="40px"
              className="object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <span className="truncate text-sm font-bold text-black group-hover:underline transition-colors">
                {post.author_name}
              </span>
              {post.author_verified && (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-brand" />
              )}
            </div>
            <p className="truncate text-xs text-zinc-500">
              @{post.author_username}
              {post.location_name ? ` • ${post.location_name}` : ""}
            </p>
          </div>
        </Link>

        <Badge variant="default" className="shrink-0 text-[10px]">
          {post.sport_category}
        </Badge>
      </div>

      {/* Photo (optional — text-only posts skip the image frame) */}
      {post.media_type === "IMAGE" && post.media_url && (
        <div className="relative aspect-[16/10] w-full bg-[#09090B]">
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

          {post.venue_name && post.venue_slug && (
            <Link
              href={`/venues/${post.venue_slug}`}
              className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] inline-flex items-center gap-1.5 rounded-full bg-[#09090B]/85 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-brand transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span className="truncate">{post.venue_name}</span>
            </Link>
          )}
        </div>
      )}

      {post.media_type === "NONE" && post.venue_name && post.venue_slug && (
        <div className="px-4 pb-1">
          <Link
            href={`/venues/${post.venue_slug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-zinc-50 px-3 py-1 text-xs font-semibold text-black hover:border-brand transition-colors"
          >
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
            <span>{post.venue_name}</span>
          </Link>
        </div>
      )}

      {/* Actions & Caption */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(post.id)}
              aria-label="Like post"
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                post.liked_by_me
                  ? "bg-brand-tint text-black"
                  : "text-zinc-700 hover:bg-zinc-100"
              }`}
            >
              <Squash active={Boolean(post.liked_by_me)}><Heart
                className={`h-4 w-4 ${post.liked_by_me ? "fill-brand" : ""}`}
              /></Squash>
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
              aria-label="Share post"
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(post.id)}
            aria-label="Save post"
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

        <p className="prose-width text-sm leading-relaxed text-black">
          <Link
            href={`/community/users/${encodeURIComponent(post.author_username)}`}
            className="font-bold mr-1.5 hover:text-black hover:underline"
          >
            @{post.author_username}
          </Link>
          {post.caption}
        </p>

        {post.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.hashtags.map((tag) => (
              <span
                key={tag}
                className="text-xs font-semibold text-black"
              >
                #{tag.replace(/^#/, "")}
              </span>
            ))}
          </div>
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
                    <div className="relative h-6 w-6 shrink-0 overflow-hidden rounded-full bg-zinc-900">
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
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
