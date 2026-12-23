"use client";

import { useState } from "react";
import { Bookmark } from "lucide-react";
import { toggleSavedVenue, useSavedVenueIds } from "@/lib/saved-venues";

/**
 * Save an arena (a bookmark). Sits on photos (overlay) or in page headers (plain).
 * Saving squashes and pops the bookmark with a small burst; removing just empties it.
 * Liking an arena is the heart on its own page (LikeVenueButton).
 */
export function SaveVenueButton({
  venueId,
  venueName,
  variant = "overlay",
  className = "",
}: {
  venueId: string;
  venueName: string;
  variant?: "overlay" | "plain";
  className?: string;
}) {
  const saved = useSavedVenueIds().includes(venueId);
  // Counts taps that added the arena; re-keying replays the pop each time.
  const [pops, setPops] = useState(0);

  return (
    <button
      type="button"
      onClick={(e) => {
        // Cards are links: saving must not open the venue.
        e.preventDefault();
        e.stopPropagation();
        if (!saved) setPops((n) => n + 1);
        toggleSavedVenue(venueId);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${venueName} from saved` : `Save ${venueName}`}
      className={`tactile relative flex items-center justify-center rounded-full cursor-pointer ${
        variant === "overlay"
          ? "h-9 w-9 bg-white/90 text-black backdrop-blur-sm hover:bg-white"
          : "h-11 w-11 border border-black/10 bg-white text-black hover:bg-zinc-50"
      } ${className}`}
    >
      {saved && pops > 0 && <span key={`b${pops}`} aria-hidden="true" className="heart-burst" />}
      <Bookmark
        key={`h${pops}`}
        className={`h-4.5 w-4.5 ${saved ? "fill-brand text-brand" : ""} ${saved && pops > 0 ? "animate-heart-pop" : ""}`}
      />
    </button>
  );
}
