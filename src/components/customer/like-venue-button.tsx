"use client";

import { useState } from "react";
import { LikeIcon } from "@/components/ui/toggle-icon";
import { toggleLikedVenue, useLikedVenueIds } from "@/lib/liked-venues";

/** Like an arena, on its own page. The heart pops once when you like it. */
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
      className={`relative flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-black hover:bg-zinc-50 active:scale-100 cursor-pointer ${className}`}
    >
      <LikeIcon active={liked} taps={pops} className="h-5 w-5" />
    </button>
  );
}
