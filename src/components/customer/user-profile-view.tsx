"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { Ban, Flag, Link2, MapPin, MessageCircle, MoreHorizontal, Share } from "lucide-react";
import { ExpandMenu, anchorOf, menuRowClass, type MenuAnchor } from "@/components/ui/expand-menu";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";
import { setBlocked, useBlockedKeys } from "@/lib/blocked-chats";
import { isFollowing } from "@/lib/my-changes";
import type { ReportKind } from "@/lib/reports";
import { ReasonSheet, type ReasonAsk } from "@/components/customer/reason-sheet";
import { FollowButton } from "@/components/customer/follow-button";
import { PostGrid } from "@/components/customer/post-feed-viewer";
import { FollowStats } from "@/components/customer/follow-stats";
import { ExpandableText } from "@/components/ui/expandable-text";
import { GameCard } from "@/components/customer/game-card";
import type { CommunityPost, Game, SocialUserProfile } from "@/types";

export function UserProfile({
  profile,
  posts,
  games,
  isMe = false,
}: {
  profile: SocialUserProfile;
  posts: CommunityPost[];
  /** Open games this player is hosting. */
  games: Game[];
  /** Your own public page: no Follow or Message. */
  isMe?: boolean;
}) {
  const [following, setFollowing] = useState(() => isFollowing(profile.id, Boolean(profile.is_following)));
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const isBlocked = useBlockedKeys().includes(profile.username.toLowerCase());
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 3000);
    return () => clearTimeout(t);
  }, [note]);

  const [asking, setAsking] = useState<ReasonAsk | null>(null);
  const closeAsking = useCallback(() => setAsking(null), []);
  function askReason(kind: ReportKind) {
    setAsking({ kind, type: "PLAYER", name: profile.full_name, username: profile.username, blockKey: profile.username.toLowerCase() });
  }

  async function copyLink() {
    closeMenu();
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/community/users/${encodeURIComponent(profile.username)}`);
      setNote("Link copied");
    } catch {
      setNote("Couldn't copy the link. Use Share profile instead.");
    }
  }
  const followerDisplay =
    profile.followers_count +
    (following && !profile.is_following
      ? 1
      : !following && profile.is_following
      ? -1
      : 0);

  return (
    <div className="mx-auto max-w-2xl space-y-10 px-4 pt-2 pb-10 sm:px-6 lg:pt-6">
      {/* Same layout as your own profile: photo, name, @username, location, bio, sports, counts. */}
      <section className="relative rounded-2xl border border-black/10 bg-white px-4 pt-4 pb-4 text-center shadow-2xs sm:px-8">
        <button
          type="button"
          aria-label="Profile options"
          aria-haspopup="dialog"
          aria-expanded={menuAnchor !== null}
          onClick={(e) => {
            setMenuAnchor(anchorOf(e.currentTarget));
          }}
          className="absolute top-2 right-2 flex h-11 w-11 items-center justify-center rounded-full text-black hover:bg-zinc-100 cursor-pointer"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden />
        </button>
        <div className="relative mx-auto h-20 w-20 overflow-hidden rounded-full bg-zinc-200">
          <Image src={profile.avatar_url} alt={profile.full_name} fill sizes="80px" className="object-cover" />
        </div>
        <h1 className="mt-2.5 inline-flex items-center gap-1 text-lg font-bold leading-tight text-black">
          {profile.full_name}
          {profile.is_verified && <VerifiedTick size="md" />}
        </h1>
        <p className="text-sm font-medium text-zinc-500">@{profile.username}</p>
        {profile.location && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
            <MapPin className="h-3.5 w-3.5 text-zinc-500" />
            {profile.location}
          </p>
        )}

        {profile.bio && (
          <div className="mx-auto mt-2 max-w-md">
            <ExpandableText text={profile.bio} lines={3} className="text-sm leading-relaxed text-zinc-700" />
          </div>
        )}

        {profile.favorite_sports.length > 0 && (
          <ul className="mt-2 flex flex-wrap justify-center gap-1.5" aria-label="Sports">
            {profile.favorite_sports.map((sport) => (
              <li key={sport} className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-black">
                {sport}
              </li>
            ))}
          </ul>
        )}

        <FollowStats username={profile.username} moments={posts.length} followers={followerDisplay} following={profile.following_count} />

        {!isMe && (
        <div className="mx-auto mt-3 grid max-w-sm grid-cols-2 gap-2">
          <FollowButton userId={profile.id} initialFollowing={Boolean(profile.is_following)} onChange={setFollowing} className="w-full" />
          <Link
            href={`/messages?to=${encodeURIComponent(profile.username)}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-zinc-100 px-4 text-sm font-semibold text-black hover:bg-zinc-200"
          >
            <MessageCircle className="h-4 w-4" />
            Message
          </Link>
        </div>
        )}
      </section>

      {games.length > 0 && (
        <section aria-labelledby="user-games" className="space-y-3">
          <h2 id="user-games" className="text-lg font-bold text-black">Open games</h2>
          <ul className="space-y-3">
            {games.map((g) => (
              <li key={g.id}>
                <GameCard game={g} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="user-posts" className="space-y-3">
        <h2 id="user-posts" className="text-lg font-bold text-black">Moments</h2>
        <PostGrid posts={posts} title="Moments" subtitle={`@${profile.username}`} emptyText="No moments yet." />
      </section>

      <ExpandMenu anchor={menuAnchor} onClose={closeMenu} label={`Options for ${profile.full_name}`}>
        <ul>
          <li>
            <button
              type="button"
              className={menuRowClass}
              onClick={() => {
                closeMenu();
                setShareItem({
                  title: "Share profile",
                  text: `${profile.full_name} on PlayPort`,
                  path: `/community/users/${encodeURIComponent(profile.username)}`,
                });
              }}
            >
              <Share className="h-5 w-5" aria-hidden /> Share profile
            </button>
          </li>
          <li>
            <button type="button" className={menuRowClass} onClick={copyLink}>
              <Link2 className="h-5 w-5" aria-hidden /> Copy link
            </button>
          </li>
          {!isMe && (
            <>
              <li className="mx-3 my-1 border-t border-black/5" aria-hidden />
              <li>
                <button
                  type="button"
                  className={`${menuRowClass} text-red-700`}
                  onClick={() => {
                    closeMenu();
                    if (!isBlocked) return askReason("BLOCK");
                    setBlocked(profile.username.toLowerCase(), false);
                    setNote(`${profile.full_name} is unblocked`);
                  }}
                >
                  <Ban className="h-5 w-5" aria-hidden /> {isBlocked ? "Unblock" : "Block"}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`${menuRowClass} text-red-700`}
                  onClick={() => {
                    closeMenu();
                    askReason("REPORT");
                  }}
                >
                  <Flag className="h-5 w-5" aria-hidden /> Report
                </button>
              </li>
            </>
          )}
        </ul>
      </ExpandMenu>
      <ReasonSheet ask={asking} onClose={closeAsking} onNote={setNote} />
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={setNote} />
      {note && (
        <p
          role="status"
          className="animate-toast-in fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit max-w-[calc(100%-2rem)] rounded-md bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lg md:bottom-8"
        >
          {note}
        </p>
      )}
    </div>
  );
}
