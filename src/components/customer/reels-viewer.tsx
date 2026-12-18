"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Squash } from "@/components/ui/squash";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Heart,
  Loader2,
  MapPin,
  MessageCircle,
  Play,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { CommunityPost } from "@/types";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";

interface ReelsViewerProps {
  reels: CommunityPost[];
  followingMap: Record<string, boolean>;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onToggleFollow: (userId: string) => void;
  onAddComment: (postId: string, body: string) => Promise<void>;
  onShare: (post: CommunityPost) => void;
}

function ReelSlide({
  reel,
  fullscreen,
  isFollowing,
  muted,
  onToggleMute,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onOpenComments,
  onShare,
}: {
  reel: CommunityPost;
  fullscreen: boolean;
  isFollowing: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onToggleLike: () => void;
  onToggleSave: () => void;
  onToggleFollow: () => void;
  onOpenComments: () => void;
  onShare: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        setInView(visible);
        const video = videoRef.current;
        if (!video) return;

        if (visible && !pausedByUser) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.65 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [pausedByUser]);

  function togglePlayPause() {
    const video = videoRef.current;
    if (!video || videoFailed) return;
    if (video.paused) {
      setPausedByUser(false);
      video.play().catch(() => {});
    } else {
      setPausedByUser(true);
      video.pause();
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative mx-auto flex w-full snap-start snap-always items-center justify-center overflow-hidden ${
        fullscreen
          ? "h-full max-w-[460px] bg-black"
          : "h-[calc(100dvh-13rem)] min-h-[520px] max-h-[760px] max-w-[420px] rounded-3xl bg-[#09090B] shadow-layered-lg"
      }`}
    >
      {/* 9:16 Video or Fallback Motion Frame */}
      {!videoFailed ? (
        <video
          ref={videoRef}
          src={inView ? reel.media_url : undefined}
          poster={reel.thumbnail_url ?? undefined}
          muted={muted}
          loop
          playsInline
          preload={inView ? "auto" : "metadata"}
          onClick={togglePlayPause}
          onWaiting={() => setBuffering(true)}
          onPlaying={() => setBuffering(false)}
          onError={() => setVideoFailed(true)}
          className="h-full w-full cursor-pointer object-cover"
        />
      ) : (
        <div
          onClick={() => setPausedByUser((p) => !p)}
          className="relative h-full w-full cursor-pointer overflow-hidden"
        >
          <Image
            src={reel.thumbnail_url ?? "/images/athletes/football-kick.jpg"}
            alt={reel.caption}
            fill
            sizes="420px"
            className={`object-cover ${pausedByUser ? "" : "animate-athlete-motion-a"}`}
          />
        </div>
      )}

      {/* Cinematic top/bottom readability scrim */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/45" />

      {/* Top Overlay: Sport badge & Mute button */}
      <div className={`absolute right-3 flex items-center justify-between ${fullscreen ? "top-[max(0.75rem,env(safe-area-inset-top))] left-14" : "top-3 left-4"}`}>
        <span className="text-sm font-bold text-white drop-shadow">
          {reel.sport_category}
        </span>
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? "Unmute video" : "Mute video"}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80 cursor-pointer"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Center Buffering / Paused indicator */}
      {buffering && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Loader2 className="h-9 w-9 animate-spin text-brand" />
        </div>
      )}
      {pausedByUser && !buffering && (
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label="Resume video"
          className="absolute flex h-14 w-14 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md cursor-pointer"
        >
          <Play className="h-6 w-6 fill-white ml-0.5" />
        </button>
      )}

      {/* Right Rail: Like, Comment, Share, Save */}
      <div className="absolute right-3 bottom-20 flex flex-col items-center gap-4 text-white">
        <button
          type="button"
          onClick={onToggleLike}
          aria-label="Like reel"
          className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 backdrop-blur-md">
            <Squash active={Boolean(reel.liked_by_me)}><Heart
              className={`h-5 w-5 ${
                reel.liked_by_me ? "fill-brand text-brand" : "text-white"
              }`}
            /></Squash>
          </span>
          <span className="text-[11px] font-bold tabular-nums">{reel.likes_count}</span>
        </button>

        <button
          type="button"
          onClick={onOpenComments}
          aria-label="Comment on reel"
          className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 backdrop-blur-md">
            <MessageCircle className="h-5 w-5 text-white" />
          </span>
          <span className="text-[11px] font-bold tabular-nums">
            {reel.comments.length}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleSave}
          aria-label="Save reel"
          className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 backdrop-blur-md">
            <Bookmark
              className={`h-5 w-5 ${
                reel.saved_by_me ? "fill-brand text-brand" : "text-white"
              }`}
            />
          </span>
          <span className="text-[11px] font-bold">Save</span>
        </button>

        <button
          type="button"
          onClick={onShare}
          aria-label="Share reel"
          className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/55 backdrop-blur-md">
            <Share2 className="h-5 w-5 text-white" />
          </span>
          <span className="text-[11px] font-bold">Share</span>
        </button>
      </div>

      {/* Bottom Creator, Venue Tag & Caption */}
      <div className="absolute right-16 bottom-4 left-4 space-y-2 text-white">
        <div className="flex items-center gap-2.5">
          <Link
            href={`/community/users/${encodeURIComponent(reel.author_username)}`}
            className="flex items-center gap-2 min-w-0"
          >
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-brand">
              <Image
                src={reel.author_avatar}
                alt={reel.author_name}
                fill
                sizes="36px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-sm font-bold truncate">
                @{reel.author_username}
                {reel.author_verified && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand shrink-0" />
                )}
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onToggleFollow}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
              isFollowing
                ? "border border-white/30 bg-white/15 text-white"
                : "bg-brand text-white"
            }`}
          >
            {isFollowing ? "Following" : "Follow"}
          </button>
        </div>

        <p className="text-xs leading-relaxed text-zinc-100 line-clamp-2">
          {reel.caption}
        </p>

        {reel.hashtags.length > 0 && (
          <p className="text-[11px] font-semibold text-brand truncate">
            {reel.hashtags.map((h) => `#${h.replace(/^#/, "")}`).join(" ")}
          </p>
        )}

        {reel.venue_name && reel.venue_slug && (
          <Link
            href={`/venues/${reel.venue_slug}`}
            className="max-w-full inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm hover:bg-brand-hover transition-colors"
          >
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{reel.venue_name}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export function ReelsViewer({
  reels,
  followingMap,
  onToggleLike,
  onToggleSave,
  onToggleFollow,
  onAddComment,
  onShare,
}: ReelsViewerProps) {
  const [muted, setMuted] = useState(true);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  useHideBottomNav(commentPostId !== null);
  const [commentBody, setCommentBody] = useState("");
  const [sending, setSending] = useState(false);

  const activeReel = reels.find((r) => r.id === commentPostId) ?? null;

  // Reels sit in the page like cards; the moment you scroll, they go full screen
  // (like Instagram) and keep you on the reel you were watching.
  const [fullscreen, setFullscreen] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const resumeIndex = useRef(0);

  // Leaving full screen reflows the list, which fires a scroll; ignore it briefly.
  const quietUntil = useRef(0);

  function enterFullscreen() {
    if (Date.now() < quietUntil.current) return;
    const sc = scrollerRef.current;
    const first = sc?.firstElementChild as HTMLElement | null;
    if (sc && first) resumeIndex.current = Math.round(sc.scrollTop / (first.offsetHeight + 20));
    setFullscreen(true);
  }

  useLayoutEffect(() => {
    const sc = scrollerRef.current;
    if (!fullscreen || !sc) return;
    sc.scrollTop = resumeIndex.current * sc.clientHeight;
  }, [fullscreen]);

  // Scrolling the page itself (not just the reel list) also opens the player.
  useEffect(() => {
    if (fullscreen) return;
    const onScroll = () => window.scrollY > 40 && enterFullscreen();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [fullscreen]);

  const exitRef = useRef(() => {});
  useEffect(() => {
    exitRef.current = exitFullscreen;
  });
  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && exitRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  function exitFullscreen() {
    quietUntil.current = Date.now() + 600;
    const sc = scrollerRef.current;
    const index = sc ? Math.round(sc.scrollTop / Math.max(1, sc.clientHeight)) : 0;
    setFullscreen(false);
    window.scrollTo({ top: 0 });
    // Back in the page on the same reel.
    requestAnimationFrame(() => {
      const list = scrollerRef.current;
      const first = list?.firstElementChild as HTMLElement | null;
      if (list && first) list.scrollTop = index * (first.offsetHeight + 20);
    });
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeReel || !commentBody.trim()) return;
    setSending(true);
    try {
      await onAddComment(activeReel.id, commentBody.trim());
      setCommentBody("");
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      role={fullscreen ? "dialog" : undefined}
      aria-label={fullscreen ? "Reels" : undefined}
      className={
        fullscreen
          ? "fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[45] bg-black md:bottom-0"
          : "relative"
      }
    >
      {fullscreen && (
        <button
          type="button"
          onClick={exitFullscreen}
          aria-label="Exit full screen"
          className="absolute top-[max(0.5rem,env(safe-area-inset-top))] left-2 z-10 flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10 cursor-pointer md:left-[calc(50%-230px+0.5rem)]"
        >
          <ArrowLeft className="h-6 w-6 drop-shadow" />
        </button>
      )}
      <div
        ref={scrollerRef}
        onScroll={(e) => !fullscreen && e.currentTarget.scrollTop > 24 && enterFullscreen()}
        className={`snap-y snap-mandatory overflow-y-auto overscroll-contain no-scrollbar ${
          fullscreen ? "h-full" : "h-[calc(100dvh-12rem)] min-h-[540px] space-y-5 pb-6"
        }`}
      >
        {reels.map((reel) => (
          <ReelSlide
            key={reel.id}
            reel={reel}
            fullscreen={fullscreen}
            isFollowing={Boolean(followingMap[reel.author_id])}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
            onToggleLike={() => onToggleLike(reel.id)}
            onToggleSave={() => onToggleSave(reel.id)}
            onToggleFollow={() => onToggleFollow(reel.author_id)}
            onOpenComments={() => setCommentPostId(reel.id)}
            onShare={() => onShare(reel)}
          />
        ))}
      </div>

      {/* Bottom Sheet Comments Drawer for Active Reel */}
      {activeReel && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 text-black shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <h3 className="font-display text-lg font-extrabold uppercase">
                Comments ({activeReel.comments.length})
              </h3>
              <button
                type="button"
                onClick={() => setCommentPostId(null)}
                aria-label="Close comments"
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="my-4 flex-1 space-y-3 overflow-y-auto">
              {activeReel.comments.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  Be the first athlete to comment on this reel.
                </p>
              ) : (
                activeReel.comments.map((cmt) => (
                  <div key={cmt.id} className="flex items-start gap-2.5 text-xs">
                    <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full bg-zinc-900">
                      <Image
                        src={cmt.author_avatar}
                        alt={cmt.author_name}
                        fill
                        sizes="28px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 rounded-2xl bg-zinc-100 px-3 py-2">
                      <p className="font-bold text-black">@{cmt.author_username}</p>
                      <p className="mt-0.5 text-zinc-700">{cmt.body}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={submitComment} className="flex items-center gap-2 pt-2 border-t border-black/10">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Add a comment..."
                className="h-10 flex-1 rounded-xl border border-black/10 px-3 text-sm focus:border-brand focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !commentBody.trim()}
                aria-label="Post comment"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white disabled:opacity-40 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
