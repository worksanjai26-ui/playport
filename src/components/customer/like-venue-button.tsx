"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { toggleLikedVenue, useLikedVenueIds } from "@/lib/liked-venues";

/** Like an arena, on its own page. The heart crouches, pops and bursts when you like it. */
export function LikeVenueButton({ venueId, venueName, className = "" }: { venueId: string; venueName: string; className?: string }) {
  const liked = useLikedVenueIds().includes(venueId);
  const [pops, setPops] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        if (!liked) setPops((n) => n + 1);
        toggleLikedVenue(venueId);
      }}
      aria-pressed={liked}
      aria-label={liked ? `Unlike ${venueName}` : `Like ${venueName}`}
      className={`tactile relative flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-black hover:bg-zinc-50 cursor-pointer ${className}`}
    >
      {liked && pops > 0 && <span key={`b${pops}`} aria-hidden="true" className="heart-burst" />}
      <Heart
        key={`h${pops}`}
        className={`optical-heart h-5 w-5 ${liked ? "fill-brand text-brand" : ""} ${liked && pops > 0 ? "animate-heart-pop" : ""}`}
      />
    </button>
  );
}
