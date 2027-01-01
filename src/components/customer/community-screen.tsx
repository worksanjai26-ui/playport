"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { Camera, Images, Search, Users } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { noteMark, withMyPosts } from "@/lib/my-changes";
import { communityRecent } from "@/lib/recent-searches";
import { EmptyState } from "@/components/ui/empty-state";
import { CommunityPost as CommunityPostCard } from "@/components/customer/community-post";
import { forgivingFilter, suggestCorrection } from "@/lib/search/forgiving";
import type { CommunityPost, Game, SocialUserProfile } from "@/types";
import type { InviteBooking } from "@/lib/invites";
import { PostComments } from "@/components/customer/post-comments";
import { useCommentActions } from "@/hooks/use-comment-actions";
import { usePostMenu } from "@/hooks/use-post-menu";
import { useOpenComments } from "@/hooks/use-open-comments";
import { GamesTab } from "@/components/customer/games-tab";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { SearchButton } from "@/components/ui/search-bar";
import { useTabHome } from "@/lib/tab-home";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";

interface CommunityScreenProps {
  initialPosts: CommunityPost[];
  profiles: SocialUserProfile[];
  /** From /community?q=, set by the Community search screen. */
  initialQuery?: string;
  games: Game[];
  inviteBookings: InviteBooking[];
  userId: string;
}

export function CommunityScreen({
  initialPosts,
  profiles,
  initialQuery = "",
  games,
  inviteBookings,
  userId,
}: CommunityScreenProps) {
  const router = useRouter();
  // Games is first; links to a post or a search open Posts. Read from the address, not the server's
  // copy of the page, which Back may bring back from before you switched.
  const params = useSearchParams();
  const [tab, setTab] = useState<"games" | "posts">(() =>
    params.get("tab") === "posts" || params.get("q") || params.get("post") ? "posts" : "games"
  );
  // Kept in the address, so Back returns to the tab you were on.
  function switchTab(next: "games" | "posts") {
    setTab(next);
    window.scrollTo(0, 0);
    window.history.replaceState(null, "", next === "posts" ? "/community?tab=posts" : "/community");
  }
  useTabHome(() => {
    if (tab !== "games") switchTab("games");
  });
  const [posts, setPosts] = useState<CommunityPost[]>(() => withMyPosts(initialPosts));
  const comments = useCommentActions(setPosts);
  const openComments = useOpenComments();
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  // One search for both athletes and moments; empty shows the whole feed.
  const [query, setQueryState] = useState(initialQuery);
  // Clearing the search also clears ?q= from the address.
  function setQuery(next: string) {
    setQueryState(next);
    if (!next && initialQuery) router.replace("/community?tab=posts", { scroll: false });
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
  const openPost = feedPosts.find((p) => p.id === openComments.openId);
  const filtering = Boolean(q) || show !== "all" || sport !== null;

  async function toggleLike(postId: string) {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const nextActive = !post.liked_by_me;
    noteMark("LIKE", post, nextActive);
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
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
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    const nextActive = !post.saved_by_me;
    noteMark("SAVE", post, nextActive);
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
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

  function handleShare(post: CommunityPost) {
    setShareItem({ title: "Share post", text: `${post.author_name} on PlayPort`, path: `/community?post=${post.id}` });
  }

  function showShareNote(text: string) {
    setShareNote(text);
    setTimeout(() => setShareNote(null), 2200);
  }

  const postMenu = usePostMenu({ posts, actions: comments, onLike: toggleLike, onSave: toggleSave, onShare: handleShare, onNote: showShareNote });

  return (
    <div className="mx-auto max-w-5xl px-4 pt-1 pb-6 sm:px-6 sm:pt-5 sm:pb-8 space-y-4">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={showShareNote} />
      {postMenu.menu}
      <h1 className="sr-only">Community</h1>
      <div className="mx-auto flex max-w-2xl items-center gap-2.5">
        <GlideTabs
          ariaLabel="Community sections"
          className="min-w-0 flex-1"
          value={tab}
          onChange={switchTab}
          items={[
            { key: "games", label: "Games", icon: Users },
            { key: "posts", label: "Posts", icon: Images },
          ]}
        />
        {/* Opens the Community search: recent, popular, athletes and #tags as you type. */}
        <SearchButton href={`/community/search${query ? `?q=${encodeURIComponent(query)}` : ""}`} label="Search Community" />
      </div>
      {tab === "games" ? <GamesTab initialGames={games} bookings={inviteBookings} userId={userId} /> : (
      <>
      {shareNote && (
        <p role="status" className="animate-fade-in pointer-events-none fixed bottom-24 left-1/2 z-50 m-0! w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lg">
          {shareNote}
        </p>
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
        <div className={openPost ? "lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-6" : undefined}>
        <div data-feed-column className={`mx-auto max-w-2xl space-y-3 ${openPost ? "lg:mx-0 lg:max-w-none" : ""}`}>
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
                body="Photos players share from their games show up here. Post yours from your profile."
                action={{ label: "Go to my profile", href: "/profile" }}
              />
            )
          ) : (
            feedPosts.map((post) => (
              <CommunityPostCard
                key={post.id}
                post={post}
                onToggleLike={toggleLike}
                onToggleSave={toggleSave}
                onLikeComment={comments.like}
                onToggleComments={openComments.toggle}
                commentsOpen={post.id === openPost?.id}
                onMenu={postMenu.openMenu}
                onShare={handleShare}
              />
            ))
          )}
        </div>
        {openPost && (
          <PostComments
            key={openPost.id}
            post={openPost}
            actions={comments}
            onClose={openComments.close}
            panelClassName="top-[76px] h-[calc(100dvh-96px)]"
          />
        )}
        </div>
      )}
      </>
      )}
    </div>
  );
}
