"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, MapPin, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CommunityPost, SocialUserProfile } from "@/types";

export function UserProfile({
  profile,
  posts,
}: {
  profile: SocialUserProfile;
  posts: CommunityPost[];
}) {
  const [following, setFollowing] = useState(Boolean(profile.is_following));
  const followerDisplay =
    profile.followers_count +
    (following && !profile.is_following
      ? 1
      : !following && profile.is_following
      ? -1
      : 0);

  function toggleFollow() {
    const next = !following;
    setFollowing(next);
    fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TOGGLE_FOLLOW",
        targetUserId: profile.id,
        follow: next,
      }),
    }).catch(() => {});
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 space-y-6">
      <Link
        href="/community"
        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-600 hover:text-black hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Community
      </Link>

      <div className="rounded-3xl border border-black/10 bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-3xl bg-[#09090B] ring-2 ring-brand">
              <Image
                src={profile.avatar_url}
                alt={profile.full_name}
                fill
                sizes="80px"
                className="object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="font-display text-3xl font-extrabold uppercase text-black">
                  {profile.full_name}
                </h1>
                {profile.is_verified && (
                  <CheckCircle2 className="h-5 w-5 text-brand" />
                )}
              </div>
              <p className="text-sm font-medium text-zinc-500">
                @{profile.username}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-zinc-600">
                <MapPin className="h-3.5 w-3.5 text-brand" />
                {profile.location}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={following ? "outline" : "accent"}
              size="sm"
              onClick={toggleFollow}
            >
              {following ? "Following" : "Follow"}
            </Button>
            <Link href="/messages?tab=direct">
              <Button type="button" variant="default" size="sm">
                <MessageCircle className="h-4 w-4" />
                Message
              </Button>
            </Link>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-700">{profile.bio}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {profile.favorite_sports.map((sport) => (
            <Badge key={sport} variant="default">
              {sport}
            </Badge>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-black/5 pt-4 text-center">
          <div>
            <p className="font-display text-2xl font-extrabold text-black tabular-nums">
              {posts.length || profile.posts_count}
            </p>
            <p className="text-xs font-semibold text-zinc-500">Posts</p>
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold text-black tabular-nums">
              {followerDisplay}
            </p>
            <p className="text-xs font-semibold text-zinc-500">Followers</p>
          </div>
          <div>
            <p className="font-display text-2xl font-extrabold text-black tabular-nums">
              {profile.following_count}
            </p>
            <p className="text-xs font-semibold text-zinc-500">Following</p>
          </div>
        </div>
      </div>

      {/* Athlete Posts Grid */}
      <div>
        <h2 className="mb-4 font-display text-2xl font-extrabold uppercase text-black">
          Posts &amp; Highlights
        </h2>
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
            No public posts yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href="/community"
                className="group relative aspect-square overflow-hidden rounded-2xl bg-[#09090B]"
              >
                {post.thumbnail_url || post.media_url ? (
                  <Image
                    src={post.thumbnail_url ?? post.media_url}
                    alt={post.caption}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-zinc-200">
                    {post.caption}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <span className="absolute top-2.5 right-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                  {post.sport_category}
                </span>
                <p className="absolute bottom-2.5 left-3 right-3 text-xs text-white line-clamp-2">
                  {post.caption}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
