"use client";

import Image from "next/image";
import { Squash } from "@/components/ui/squash";
import Link from "next/link";
import { ArrowUpRight, Bookmark, Heart, Megaphone, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FeedItem } from "@/types";
import { feedHref, feedLabel } from "@/lib/feed-link";

interface AdvertisementCardProps {
  item: FeedItem;
  liked: boolean;
  saved: boolean;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
  onShare: (item: FeedItem) => void;
}

export function AdvertisementCard({
  item,
  liked,
  saved,
  onToggleLike,
  onToggleSave,
  onShare,
}: AdvertisementCardProps) {
  const displayLikes = item.likes_count + (liked && !item.liked_by_me ? 1 : !liked && item.liked_by_me ? -1 : 0);

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#09090B] text-white shadow-sm transition-all duration-300 hover:border-brand/70">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-900">
        <Image
          src={item.image_url}
          alt={item.title}
          fill
          sizes="(max-width: 640px) 88vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-black/35 to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            <Megaphone className="h-3 w-3" />
            Sponsored
          </span>
          {item.sport_tag && (
            <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-xs">
              {item.sport_tag}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
          {item.sponsor_name ?? item.venue_name ?? "PlayPort Partner"}
        </p>
        <h3 className="mt-1 font-display text-xl font-extrabold uppercase leading-tight tracking-wide text-white">
          {item.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
          {item.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onToggleLike(item.id)}
              aria-label="Like sponsored post"
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                liked ? "text-brand bg-white/10" : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Squash active={liked}><Heart className={`h-4 w-4 ${liked ? "fill-brand" : ""}`} /></Squash>
              <span className="tabular-nums">{displayLikes}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(item.id)}
              aria-label="Save sponsored post"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                saved ? "text-brand bg-white/10" : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Bookmark className={`h-4 w-4 ${saved ? "fill-brand" : ""}`} />
            </button>
            <button
              type="button"
              onClick={() => onShare(item)}
              aria-label="Share promotion"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Share className="h-4 w-4" />
            </button>
          </div>

          <Link href={feedHref(item)}>
            <Button variant="accent" size="sm" className="text-xs font-bold whitespace-nowrap">
              {feedLabel(item)}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
