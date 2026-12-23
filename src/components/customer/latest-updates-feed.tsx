"use client";

import Image from "next/image";
import { Squash } from "@/components/ui/squash";
import Link from "next/link";
import { ArrowRight, Bookmark, Clock, Heart, Share } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { FeedItem } from "@/types";
import { feedHref, feedLabel } from "@/lib/feed-link";

interface LatestUpdatesFeedProps {
  updates: FeedItem[];
  likedIds: Record<string, boolean>;
  savedIds: Record<string, boolean>;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onShare: (item: FeedItem) => void;
}

export function LatestUpdatesFeed({
  updates,
  likedIds,
  savedIds,
  onToggleLike,
  onToggleSave,
  onShare,
}: LatestUpdatesFeedProps) {
  return (
    <div className="space-y-4">
      {updates.map((update) => {
        const liked = Boolean(likedIds[update.id]);
        const saved = Boolean(savedIds[update.id]);
        const likes = update.likes_count + (liked ? 1 : 0);

        return (
          <article
            key={update.id}
            className="relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-black/10 bg-white p-4 shadow-2xs transition-colors hover:border-brand/50 sm:flex-row sm:items-center"
          >
            <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:h-32 sm:w-48">
              <Image
                src={update.image_url}
                alt={update.title}
                fill
                sizes="(max-width: 640px) 100vw, 192px"
                className="object-cover"
              />
            </div>

            <div className="flex flex-1 flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {update.sport_tag && (
                  <Badge variant="default" className="text-[10px]">
                    {update.sport_tag}
                  </Badge>
                )}
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                  <Clock className="h-3 w-3 text-brand" />
                  {new Intl.DateTimeFormat("en-IN", {
                    day: "2-digit",
                    month: "short",
                    timeZone: "Asia/Kolkata",
                  }).format(new Date(update.created_at))}
                  {" • "}
                  {update.city}
                </span>
              </div>

              <h3 className="mt-1.5 text-base font-bold leading-snug text-black">
                {/* The whole card opens the update's own page; the buttons below stay tappable. */}
                <Link href={`/updates/${update.id}`} className="after:absolute after:inset-0 after:content-['']">
                  {update.title}
                </Link>
              </h3>

              <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleLike(update.id)}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      liked
                        ? "bg-brand-tint text-black"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    <Squash active={liked}><Heart className={`h-3.5 w-3.5 ${liked ? "fill-brand" : ""}`} /></Squash>
                    <span className="tabular-nums">{likes}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(update.id)}
                    aria-label="Save update"
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl cursor-pointer ${
                      saved
                        ? "bg-brand-tint text-black"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-brand" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onShare(update)}
                    aria-label="Share update"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                  >
                    <Share className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Link
                  href={feedHref(update)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-black hover:underline"
                >
                  {feedLabel(update)}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
