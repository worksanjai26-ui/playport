"use client";
import { VerifiedTick } from "@/components/ui/verified-tick";

import { useState } from "react";
import Image from "next/image";
import { Heart, MapPin } from "lucide-react";
import { CreatePost } from "@/components/customer/create-post";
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
    <div className="mx-auto max-w-4xl space-y-5">
      <CreatePost
        venues={venues}
        authorName={ownerName}
        authorUsername={ownerUsername}
        onCreated={(post) => setPosts((prev) => [post, ...prev])}
      />

      <div className="space-y-4">
        <p className="text-sm font-bold text-black">Your posts</p>

        {posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-10 text-center text-sm text-zinc-500">
            No posts yet. Share a tournament, offer or photo from your venue above.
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
                  <span className="keep-light-palette shrink-0 rounded-md bg-black px-2.5 py-1 text-[11px] font-semibold text-white">
                    {post.sport_category}
                  </span>
                </div>

                {post.media_type === "IMAGE" && post.media_url && (
                  <div className="relative aspect-[16/10] w-full bg-zinc-100">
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
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                        {post.venue_name}
                      </span>
                    ) : (
                      <span>Partner Update</span>
                    )}
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Heart className="h-3.5 w-3.5 text-zinc-500" />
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
