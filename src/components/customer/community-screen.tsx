"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { LayoutGrid, Search, Users } from "lucide-react";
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
    <div className="mx-auto max-w-5xl px-4 pt-3 pb-6 sm:px-6 sm:pt-5 sm:pb-8 space-y-5">
      <h1 className="sr-only">Community</h1>
      {/* Feed | Athletes tabs, with the + New moment button beside them */}
      <div className="flex items-center gap-3">
        <GlideTabs
          ariaLabel="Community sections"
          value={view}
          onChange={setView}
          className="min-w-0 flex-1"
          items={[
            { key: "feed", label: "Feed", icon: LayoutGrid },
            { key: "players", label: "Athletes", icon: Users },
          ]}
        />
        <CreatePost
          iconOnly
          venues={venues}
          authorName={currentUserName}
          authorUsername={currentUsername}
          onCreated={(newPost) => {
            setPosts((prev) => [newPost, ...prev]);
            setView("feed");
          }}
        />
      </div>

      {view === "players" ? (
        <label className="flex h-11 items-center gap-2 rounded-2xl bg-zinc-100 px-3.5 focus-within:ring-2 focus-within:ring-black">
          <Search className="h-4 w-4 shrink-0 text-zinc-600" />
          <span className="sr-only">Search athletes</span>
          <input
            type="search"
            enterKeyHint="search"
            value={playerQuery}
            onChange={(e) => setPlayerQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-sm font-medium text-black placeholder:text-zinc-500 outline-none"
          />
        </label>
      ) : (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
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
        <div className="rounded-2xl border border-brand/30 bg-brand-tint px-4 py-2 text-xs font-semibold text-black">
          {shareNote}
        </div>
      )}

      {view === "feed" && (
        <div className="mx-auto max-w-2xl space-y-5">
          {feedPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
              No {sportFilter} moments yet. Share the first one!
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

      {/* Athletes: plain, compact account rows (no boxes, no Follow button). */}
      {view === "players" && (
        <ul className="-mx-1 divide-y divide-black/[0.04]">
          {shownPlayers.length === 0 && (
            <li className="py-10 text-center text-sm text-zinc-600">
              No athletes match &ldquo;{playerQuery}&rdquo;. Try a name, @username, sport or area.
            </li>
          )}
          {shownPlayers.map((player) => (
            <li key={player.id}>
              <Link
                href={`/community/users/${encodeURIComponent(player.username)}`}
                className="flex items-center gap-3 rounded-xl px-1 py-2 transition-colors hover:bg-black/[0.03]"
              >
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-zinc-100">
                  <Image src={player.avatar_url} alt="" fill sizes="44px" className="object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-sm font-semibold text-black">
                    <span className="truncate">{player.username}</span>
                    {player.is_verified && (
                      <VerifiedTick />
                    )}
                  </span>
                  <span className="block truncate text-xs text-zinc-500">
                    {[player.full_name, player.favorite_sports.slice(0, 2).join(", ")].filter(Boolean).join(" • ")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
