"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { ArrowLeft, MapPin, MessageCircle } from "lucide-react";
import { FollowButton } from "@/components/customer/follow-button";
import { PostGrid } from "@/components/customer/post-feed-viewer";
import { ExpandableText } from "@/components/ui/expandable-text";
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

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 pt-2 pb-28 sm:px-6 sm:pt-4">
      <Link
        href="/community?view=players"
        className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-zinc-600 hover:text-black"
      >
        <ArrowLeft className="h-4 w-4" />
        Athletes
      </Link>

      {/* Same layout as your own profile: photo, name, @username, location, bio, sports, counts. */}
      <section className="rounded-2xl border border-black/10 bg-white px-4 pt-4 pb-4 text-center shadow-2xs sm:px-8">
        <div className="relative mx-auto h-20 w-20 overflow-hidden rounded-full bg-[#09090B] ring-2 ring-brand ring-offset-2">
          <Image src={profile.avatar_url} alt={profile.full_name} fill sizes="80px" className="object-cover" />
        </div>
        <h1 className="mt-2.5 inline-flex items-center gap-1 text-lg font-bold leading-tight text-black">
          {profile.full_name}
          {profile.is_verified && <VerifiedTick size="md" />}
        </h1>
        <p className="text-sm font-medium text-zinc-500">@{profile.username}</p>
        {profile.location && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
            <MapPin className="h-3.5 w-3.5" />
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
              <li key={sport} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-black">
                {sport}
              </li>
            ))}
          </ul>
        )}

        <dl className="mx-auto mt-3 grid max-w-sm grid-cols-3 border-t border-black/5 pt-3">
          {[
            { label: "Moments", value: posts.length || profile.posts_count },
            { label: "Followers", value: followerDisplay },
            { label: "Following", value: profile.following_count },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="text-xs font-medium text-zinc-500">{stat.label}</dt>
              <dd className="text-lg font-bold text-black tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mx-auto mt-3 grid max-w-sm grid-cols-2 gap-2">
          <FollowButton userId={profile.id} initialFollowing={Boolean(profile.is_following)} onChange={setFollowing} className="w-full" />
          <Link
            href={`/messages?to=${encodeURIComponent(profile.username)}`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-4 text-sm font-semibold text-black hover:bg-zinc-200"
          >
            <MessageCircle className="h-4 w-4" />
            Message
          </Link>
        </div>
      </section>

      <section aria-labelledby="user-posts" className="space-y-2">
        <h2 id="user-posts" className="text-base font-bold text-black">Moments</h2>
        <PostGrid posts={posts} title="Moments" subtitle={`@${profile.username}`} emptyText="No moments yet." />
      </section>
    </div>
  );
}
