"use client";
import { VerifiedTick } from "@/components/ui/verified-tick";

import { useState } from "react";
import Image from "next/image";
import { Building2, Heart, MapPin, ShieldAlert } from "lucide-react";
import { CreatePost } from "@/components/customer/create-post";
import { Badge } from "@/components/ui/badge";
import type { CommunityPost, VenueSummary } from "@/types";

interface OwnerPostsClientProps {
  initialPosts: CommunityPost[];
  venues: VenueSummary[];
  ownerName: string;
  ownerUsername: string;
}

export function OwnerPostsClient({
  initialPosts,
  venues,
  ownerName,
  ownerUsername,
}: OwnerPostsClientProps) {
  const [posts, setPosts] = useState<CommunityPost[]>(initialPosts);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl border border-black/10 bg-[#09090B] p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-brand">
              <Building2 className="h-3.5 w-3.5" /> Arena Partner Feed
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold uppercase sm:text-3xl">
              Arena Announcements &amp; Posts
            </h1>
            <p className="mt-1 text-sm text-zinc-300">
              Publish tournament announcements, venue photo highlights, and slot updates for players.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-zinc-300 max-w-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-white">
              <ShieldAlert className="h-3.5 w-3.5 text-brand" /> Owner Policy
            </span>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
              Arena Owners can publish posts and manage bookings, while player venue booking is restricted to Customer accounts.
            </p>
          </div>
        </div>
      </div>

      <CreatePost
        venues={venues}
        authorName={ownerName}
        authorUsername={ownerUsername}
        onCreated={(post) => setPosts((prev) => [post, ...prev])}
      />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold uppercase text-black">
            Published Posts ({posts.length})
          </h2>
          <Badge variant="default">Text &amp; Photo Posts</Badge>
        </div>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center text-sm text-zinc-500">
            No posts published yet. Share an update or photo from your arena above.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {posts.map((post) => (
              <article
                key={post.id}
                className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-2xs flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-black/5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-black">
                        {post.author_name}
                      </span>
                      {post.author_verified && (
                        <VerifiedTick />
                      )}
                    </div>
                    <p className="truncate text-[11px] text-zinc-500">
                      @{post.author_username}
                      {post.location_name ? ` • ${post.location_name}` : ""}
                    </p>
                  </div>
                  <Badge variant="default" className="shrink-0 text-[10px]">
                    {post.sport_category}
                  </Badge>
                </div>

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
                      sizes="(max-width: 768px) 100vw, 420px"
                      className="object-cover"
                    />
                  </div>
                )}

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-2">
                    <p className="text-sm leading-relaxed text-zinc-800">{post.caption}</p>
                    {post.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {post.hashtags.map((tag) => (
                          <span
                            key={tag}
                            className="text-xs font-semibold text-brand"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-black/5 text-xs text-zinc-500">
                    {post.venue_name ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
                        <MapPin className="h-3.5 w-3.5 text-brand" />
                        {post.venue_name}
                      </span>
                    ) : (
                      <span>Partner Update</span>
                    )}
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Heart className="h-3.5 w-3.5 text-brand" />
                      {post.likes_count}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
