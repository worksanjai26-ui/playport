"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, LayoutGrid, Search, Users } from "lucide-react";
import { CommunityPost as CommunityPostCard } from "@/components/customer/community-post";
import { forgivingFilter } from "@/lib/search/forgiving";
import { CreatePost } from "@/components/customer/create-post";
import { GlideTabs } from "@/components/ui/glide-tabs";
import type { CommunityPost, SocialUserProfile, VenueSummary } from "@/types";

interface CommunityScreenProps {
  initialPosts: CommunityPost[];
  profiles: SocialUserProfile[];
  venues: VenueSummary[];
  initialView?: "feed" | "players";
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
  const [view, setView] = useState<"feed" | "players">(initialView);
  const [sportFilter, setSportFilter] = useState("All");
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [playerQuery, setPlayerQuery] = useState("");

  const shownPlayers = useMemo(
    () =>
      forgivingFilter(profiles, playerQuery.replace(/^@/, ""), (p) => [
        p.full_name,
        p.username,
        p.location,
        ...p.favorite_sports,
      ]),
    [profiles, playerQuery]
  );

  const feedPosts = useMemo(() => {
    return sportFilter === "All"
      ? posts
      : posts.filter((p) =>
          p.sport_category.toLowerCase().includes(sportFilter.toLowerCase())
        );
  }, [posts, sportFilter]);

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
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            PlayPort Network
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-black sm:text-3xl">
            Community
          </h1>
        </div>

        <CreatePost
          venues={venues}
          authorName={currentUserName}
          authorUsername={currentUsername}
          onCreated={(newPost) => {
            setPosts((prev) => [newPost, ...prev]);
            setView("feed");
          }}
        />
      </div>

      {/* Two clean sections: Feed (Text & Photo posts) | Players */}
      <GlideTabs
        ariaLabel="Community sections"
        value={view}
        onChange={setView}
        items={[
          { key: "feed", label: "Feed", icon: LayoutGrid },
          { key: "players", label: "Players", icon: Users },
        ]}
      />

      {view === "players" ? (
        <label className="flex h-11 items-center gap-2 rounded-xl bg-zinc-100 px-3.5 focus-within:ring-2 focus-within:ring-black">
          <Search className="h-4 w-4 shrink-0 text-zinc-600" />
          <span className="sr-only">Search players</span>
          <input
            type="search"
            enterKeyHint="search"
            value={playerQuery}
            onChange={(e) => setPlayerQuery(e.target.value)}
            placeholder="Search players or a sport, e.g. badminton"
            className="w-full bg-transparent text-sm font-medium text-black placeholder:text-zinc-500 outline-none"
          />
        </label>
      ) : (
        <div className="flex gap-2 overflow-x-auto no-scrollbar mask-scroll-x pb-1">
          {SPORT_FILTERS.map((sport) => (
            <button
              key={sport}
              type="button"
              onClick={() => setSportFilter(sport)}
              className={`h-9 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
                sportFilter === sport
                  ? "bg-brand text-white"
                  : "border border-black/10 bg-white text-zinc-700 hover:border-black/30"
              }`}
            >
              {sport}
            </button>
          ))}
        </div>
      )}

      {shareNote && (
        <div className="rounded-xl border border-brand/30 bg-brand-tint px-4 py-2 text-xs font-semibold text-black">
          {shareNote}
        </div>
      )}

      {view === "feed" && (
        <div className="mx-auto max-w-2xl space-y-5">
          {feedPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
              No community posts for {sportFilter} yet. Share the first text or photo update!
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

      {view === "players" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {shownPlayers.length === 0 && (
            <p className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-600 sm:col-span-2">
              No players match &ldquo;{playerQuery}&rdquo;. Try a name, @username, sport or area.
            </p>
          )}
          {shownPlayers.map((player) => (
            <Link
              key={player.id}
              href={`/community/users/${encodeURIComponent(player.username)}`}
              className="flex items-center gap-4 rounded-2xl border border-black/10 bg-white p-4 transition-colors hover:border-black/25"
            >
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-zinc-100 sm:h-16 sm:w-16">
                <Image src={player.avatar_url} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-base font-bold text-black">
                  <span className="truncate">{player.full_name}</span>
                  {player.is_verified && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" aria-label="Verified" />
                  )}
                </span>
                <span className="block truncate text-sm text-zinc-600">@{player.username}</span>
                <span className="block truncate text-xs text-zinc-500">{player.location}</span>
                {player.favorite_sports.length > 0 && (
                  <span className="mt-1.5 block truncate text-xs font-semibold text-black">
                    {player.favorite_sports.join(" · ")}
                  </span>
                )}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
