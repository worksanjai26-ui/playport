"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Film, LayoutGrid, Users } from "lucide-react";
import { CommunityPost as CommunityPostCard } from "@/components/customer/community-post";
import { ReelsViewer } from "@/components/customer/reels-viewer";
import { CreatePost } from "@/components/customer/create-post";
import { Badge } from "@/components/ui/badge";
import type { CommunityPost, SocialUserProfile, VenueSummary } from "@/types";

interface CommunityScreenProps {
  initialPosts: CommunityPost[];
  profiles: SocialUserProfile[];
  venues: VenueSummary[];
  initialView?: "feed" | "reels" | "players";
  currentUserName: string;
  currentUsername: string;
}

const SPORT_FILTERS = [
  "All",
  "Football",
  "Badminton",
  "Swimming",
  "Tennis",
  "Gaming",
  "Gym & Fitness",
];

export function CommunityScreen({
  initialPosts,
  profiles,
  venues,
  initialView = "feed",
  currentUserName,
  currentUsername,
}: CommunityScreenProps) {
  const [view, setView] = useState<"feed" | "reels" | "players">(initialView);
  const [sportFilter, setSportFilter] = useState("All");
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(profiles.map((p) => [p.id, Boolean(p.is_following)]))
  );
  const [shareNote, setShareNote] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    const base =
      sportFilter === "All"
        ? posts
        : posts.filter((p) =>
            p.sport_category.toLowerCase().includes(sportFilter.toLowerCase())
          );
    return base;
  }, [posts, sportFilter]);

  const feedPosts = useMemo(() => filteredPosts, [filteredPosts]);
  const reelsList = useMemo(
    () => filteredPosts.filter((p) => p.post_type === "REEL" || p.media_type === "VIDEO"),
    [filteredPosts]
  );

  async function toggleLike(postId: string) {
    let nextActive = true;
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        nextActive = !p.liked_by_me;
        return {
          ...p,
          liked_by_me: nextActive,
          likes_count: Math.max(0, p.likes_count + (nextActive ? 1 : -1)),
        };
      })
    );

    fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TOGGLE_INTERACTION",
        postId,
        kind: "LIKE",
        active: nextActive,
      }),
    }).catch(() => {});
  }

  async function toggleSave(postId: string) {
    let nextActive = true;
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        nextActive = !p.saved_by_me;
        return { ...p, saved_by_me: nextActive };
      })
    );

    fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TOGGLE_INTERACTION",
        postId,
        kind: "SAVE",
        active: nextActive,
      }),
    }).catch(() => {});
  }

  async function handleAddComment(postId: string, body: string) {
    await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "COMMENT", postId, body }),
    }).catch(() => {});

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          comments_count: p.comments_count + 1,
          comments: [
            ...p.comments,
            {
              id: `cmt-${Date.now()}`,
              post_id: postId,
              author_id: "self",
              author_name: currentUserName,
              author_username: currentUsername,
              author_avatar: "/images/athletes/football-kick.jpg",
              body,
              created_at: new Date().toISOString(),
            },
          ],
        };
      })
    );
  }

  function handleToggleFollow(userId: string) {
    const nextFollow = !followingMap[userId];
    setFollowingMap((prev) => ({ ...prev, [userId]: nextFollow }));

    fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TOGGLE_FOLLOW",
        targetUserId: userId,
        follow: nextFollow,
      }),
    }).catch(() => {});
  }

  async function handleShare(post: CommunityPost) {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/community?post=${post.id}`
        : "/community";
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: `${post.author_name} on PlayPort`,
          text: post.caption,
          url,
        });
        return;
      } catch {
        // Fallback below
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setShareNote(`Copied link to @${post.author_username}'s post`);
    setTimeout(() => setShareNote(null), 2200);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      {/* Header & Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="accent" className="mb-1.5">
            PlayPort Sports Network
          </Badge>
          <h1 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B]">
            Community &amp; Highlights
          </h1>
        </div>

        <CreatePost
          venues={venues}
          authorName={currentUserName}
          authorUsername={currentUsername}
          onCreated={(newPost) => {
            setPosts((prev) => [newPost, ...prev]);
            if (newPost.post_type === "REEL") setView("reels");
            else setView("feed");
          }}
        />
      </div>

      {/* Primary View Switcher: Feed | Reels | Players */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => setView("feed")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            view === "feed" ? "bg-[#09090B] text-white" : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          <LayoutGrid className={`h-4 w-4 ${view === "feed" ? "text-[#FF5500]" : ""}`} />
          <span>Feed</span>
        </button>

        <button
          type="button"
          onClick={() => setView("reels")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            view === "reels" ? "bg-[#09090B] text-white" : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          <Film className={`h-4 w-4 ${view === "reels" ? "text-[#FF5500]" : ""}`} />
          <span>Reels</span>
        </button>

        <button
          type="button"
          onClick={() => setView("players")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            view === "players" ? "bg-[#09090B] text-white" : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          <Users className={`h-4 w-4 ${view === "players" ? "text-[#FF5500]" : ""}`} />
          <span>Players</span>
        </button>
      </div>

      {/* Sport Filter Strip */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {SPORT_FILTERS.map((sport) => (
          <button
            key={sport}
            type="button"
            onClick={() => setSportFilter(sport)}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              sportFilter === sport
                ? "bg-[#FF5500] text-white"
                : "border border-zinc-200 bg-white text-zinc-700 hover:border-[#FF5500]"
            }`}
          >
            {sport}
          </button>
        ))}
      </div>

      {shareNote && (
        <div className="rounded-xl border border-[#FF5500]/30 bg-orange-50 px-4 py-2 text-xs font-semibold text-[#09090B]">
          {shareNote}
        </div>
      )}

      {/* Views */}
      {view === "feed" && (
        <div className="mx-auto max-w-2xl space-y-6">
          {feedPosts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
              No community posts for {sportFilter} yet. Share the first highlight!
            </div>
          ) : (
            feedPosts.map((post) => (
              <CommunityPostCard
                key={post.id}
                post={post}
                onToggleLike={toggleLike}
                onToggleSave={toggleSave}
                onAddComment={handleAddComment}
                onShare={handleShare}
              />
            ))
          )}
        </div>
      )}

      {view === "reels" && (
        <div>
          {reelsList.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
              No 9:16 video reels for {sportFilter} yet. Upload one via Create Post!
            </div>
          ) : (
            <ReelsViewer
              reels={reelsList}
              followingMap={followingMap}
              onToggleLike={toggleLike}
              onToggleSave={toggleSave}
              onToggleFollow={handleToggleFollow}
              onAddComment={handleAddComment}
              onShare={handleShare}
            />
          )}
        </div>
      )}

      {view === "players" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {profiles.map((player) => {
            const following = Boolean(followingMap[player.id]);
            return (
              <div
                key={player.id}
                className="flex flex-col justify-between rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xs"
              >
                <div className="flex items-start gap-4">
                  <Link
                    href={`/community/users/${encodeURIComponent(player.username)}`}
                    className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#09090B] ring-2 ring-[#FF5500]/30"
                  >
                    <Image
                      src={player.avatar_url}
                      alt={player.full_name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/community/users/${encodeURIComponent(player.username)}`}
                      className="inline-flex items-center gap-1 font-bold text-[#09090B] hover:text-[#FF5500]"
                    >
                      <span>{player.full_name}</span>
                      {player.is_verified && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#FF5500]" />
                      )}
                    </Link>
                    <p className="text-xs text-zinc-500">
                      @{player.username} • {player.location}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-600">
                      {player.bio}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {player.favorite_sports.map((sport) => (
                        <span
                          key={sport}
                          className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700"
                        >
                          {sport}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <div className="flex gap-4 text-xs">
                    <span>
                      <strong className="text-[#09090B] tabular-nums">
                        {player.posts_count}
                      </strong>{" "}
                      <span className="text-zinc-500">posts</span>
                    </span>
                    <span>
                      <strong className="text-[#09090B] tabular-nums">
                        {player.followers_count + (following && !player.is_following ? 1 : !following && player.is_following ? -1 : 0)}
                      </strong>{" "}
                      <span className="text-zinc-500">followers</span>
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <Link
                      href={`/community/users/${encodeURIComponent(player.username)}`}
                      className="rounded-xl border border-zinc-200 px-3 py-1.5 text-xs font-bold text-[#09090B] hover:border-[#FF5500]"
                    >
                      Profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleFollow(player.id)}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        following
                          ? "bg-zinc-100 text-[#09090B]"
                          : "bg-[#FF5500] text-white"
                      }`}
                    >
                      {following ? "Following" : "Follow"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
