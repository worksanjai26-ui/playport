"use client";

import { useState } from "react";
import { SaveIcon } from "@/components/ui/toggle-icon";
import { toggleSavedVenue, useSavedVenueIds } from "@/lib/saved-venues";

/**
 * Save an arena (a bookmark). Sits on photos (overlay) or in page headers (plain).
 * Saving pops the bookmark once; removing just empties it.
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
      className={`relative flex items-center justify-center rounded-xl active:scale-100 cursor-pointer ${
        variant === "overlay"
          ? "h-9 w-9 bg-white text-black shadow-sm hover:bg-zinc-50"
          : "h-11 w-11 bg-zinc-200/70 text-black hover:bg-zinc-200"
      } ${className}`}
    >
      <SaveIcon active={saved} taps={pops} className="h-4.5 w-4.5" />
    </button>
  );
}
