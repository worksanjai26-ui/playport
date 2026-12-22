"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { Camera, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { communityRecent } from "@/lib/recent-searches";
import { EmptyState } from "@/components/ui/empty-state";
import { CommunityPost as CommunityPostCard } from "@/components/customer/community-post";
import { forgivingFilter, suggestCorrection } from "@/lib/search/forgiving";
import { CreatePost } from "@/components/customer/create-post";
import type { CommunityPost, SocialUserProfile, VenueSummary } from "@/types";

interface CommunityScreenProps {
  initialPosts: CommunityPost[];
  profiles: SocialUserProfile[];
  venues: VenueSummary[];
  currentUserName: string;
  currentUsername: string;
  /** From /community?q=, set by the Community search screen. */
  initialQuery?: string;
}

export function CommunityScreen({
  initialPosts,
  profiles,
  venues,
  currentUserName,
  currentUsername,
  initialQuery = "",
}: CommunityScreenProps) {
  const router = useRouter();
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);
  const [shareNote, setShareNote] = useState<string | null>(null);
  // One search for both athletes and moments; empty shows the whole feed.
  const [query, setQueryState] = useState(initialQuery);
  // Clearing the search also clears ?q= from the address.
  function setQuery(next: string) {
    setQueryState(next);
    if (!next && initialQuery) router.replace("/community", { scroll: false });
  }
  // The filter chips were removed: search covers athletes, sports and #tags.
  const show = "all" as "all" | "athletes" | "moments";
  const sport = null as string | null;
  const q = query.trim().replace(/^[@#]/, "");

  const correction = useMemo(
    () =>
      q
        ? suggestCorrection(q, [
            ...profiles.flatMap((p) => [p.full_name, p.username, ...p.favorite_sports]),
            ...posts.flatMap((p) => [p.sport_category, p.venue_name ?? "", ...p.hashtags]),
          ])
        : null,
    [q, profiles, posts]
  );


  const searchedPlayers = useMemo(
    () =>
      q
        ? forgivingFilter(profiles, q, (p) => [
        p.full_name,
        p.username,
        p.location,
        ...p.favorite_sports,
          ]).slice(0, 6)
        : // No search words: list players only when a sport or "Athletes" is picked.
          sport || show === "athletes"
          ? profiles
          : [],
    [profiles, q, sport, show]
  );

  const searchedPosts = useMemo(
    () =>
      q
        ? forgivingFilter(posts, q, (p) => [
            p.author_name,
            p.author_username,
            p.caption,
            p.sport_category,
            p.venue_name ?? "",
            p.location_name ?? "",
            ...p.hashtags,
          ])
        : posts,
    [posts, q]
  );
  const shownPlayers = show === "moments" ? [] : sport ? searchedPlayers.filter((p) => p.favorite_sports.includes(sport)) : searchedPlayers;
  const feedPosts = show === "athletes" ? [] : sport ? searchedPosts.filter((p) => p.sport_category === sport) : searchedPosts;
  const filtering = Boolean(q) || show !== "all" || sport !== null;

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
      {/* Search (athletes and moments) with the round + New moment button beside it */}
      <div className="flex items-center gap-3">
        {/* On the search screen this same spot turns into the back button. */}
        <span className="animate-morph-in flex shrink-0">
          <CreatePost
            iconOnly
            venues={venues}
            authorName={currentUserName}
            authorUsername={currentUsername}
            onCreated={(newPost) => {
              setPosts((prev) => [newPost, ...prev]);
              setQuery("");
            }}
          />
        </span>
        {/* Opens the Community search screen: recent, popular, athletes and #tags as you type. */}
        <div className="relative min-w-0 flex-1">
          <Link
            href={`/community/search${query ? `?q=${encodeURIComponent(query)}` : ""}`}
            className="flex h-12 items-center gap-2 rounded-full bg-zinc-100 px-4 pr-12 text-sm font-medium"
          >
            <Search className="h-4 w-4 shrink-0 text-zinc-600" />
            <span className={`truncate ${query ? "text-black" : "text-[13px] font-normal text-zinc-500"}`}>{query || "Search athletes, sports, #tags"}</span>
          </Link>
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-zinc-300/70 text-black cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {shareNote && (
        <div className="rounded-2xl border border-brand/30 bg-brand-tint px-4 py-2 text-xs font-semibold text-black">
          {shareNote}
        </div>
      )}

      {filtering && (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1" aria-live="polite">
          <p className="text-sm text-black">
            <span className="font-bold tabular-nums">
              {[
                show !== "moments" && `${shownPlayers.length} ${shownPlayers.length === 1 ? "athlete" : "athletes"}`,
                show !== "athletes" && `${feedPosts.length} ${feedPosts.length === 1 ? "moment" : "moments"}`,
              ]
                .filter(Boolean)
                .join(" and ")}
            </span>
            {q && (
              <>
                {" "}for <span className="font-bold">&ldquo;{correction ?? q}&rdquo;</span>
              </>
            )}
            {correction && (
              <span className="block text-xs text-zinc-600">
                You searched for &ldquo;{q}&rdquo;. We fixed the spelling.
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
            }}
            className="h-9 text-sm font-semibold text-brand cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Athletes: plain, compact account rows (no boxes, no Follow button). */}
      {shownPlayers.length > 0 && (
        <section aria-label="Athletes">
        <h2 className="mb-1 text-sm font-bold text-zinc-500">Athletes</h2>
        <ul className="-mx-1 divide-y divide-black/[0.04]">
          {shownPlayers.map((player) => (
            <li key={player.id}>
              <Link
                href={`/community/users/${encodeURIComponent(player.username)}`}
                onClick={() => q && communityRecent.add(query)}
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
        </section>
      )}

      {(show !== "athletes" || shownPlayers.length === 0) && (!filtering || feedPosts.length > 0 || shownPlayers.length === 0) && (
        <div className="mx-auto max-w-2xl space-y-5">
          {filtering && feedPosts.length > 0 && shownPlayers.length > 0 && <h2 className="text-sm font-bold text-zinc-500">Moments</h2>}
          {feedPosts.length === 0 ? (
            filtering ? (
              <EmptyState
                icon={Search}
                title={q ? `Nothing for “${query.trim()}”` : "Nothing matches these filters"}
                body="Search finds athletes and moments by name, @username, sport, arena or hashtag."
                action={{
                  label: "Clear search and filters",
                  onClick: () => {
                    setQuery("");

                  },
                }}
              />
            ) : (
              <EmptyState
                icon={Camera}
                title="No moments yet"
                body="Photos players share from their games show up here. Tap + to post yours."
              />
            )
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

    </div>
  );
}
