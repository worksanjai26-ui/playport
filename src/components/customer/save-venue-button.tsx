"use client";

import { Bookmark } from "lucide-react";
import { toggleSavedVenue, useSavedVenueIds } from "@/lib/saved-venues";

/** Bookmark toggle for an arena. Sits on photos (overlay) or in page headers (plain). */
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
  return (
    <button
      type="button"
      onClick={(e) => {
        // Cards are links: saving must not open the venue.
        e.preventDefault();
        e.stopPropagation();
        toggleSavedVenue(venueId);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${venueName} from saved` : `Save ${venueName}`}
      className={`tactile flex items-center justify-center rounded-full cursor-pointer ${
        variant === "overlay"
          ? "h-9 w-9 bg-black/55 text-white backdrop-blur-sm hover:bg-black/70"
          : "h-11 w-11 border border-black/10 bg-white text-black hover:bg-zinc-50"
      } ${className}`}
    >
      <Bookmark className={`h-4.5 w-4.5 ${saved ? "fill-current" : ""} ${saved && variant === "plain" ? "text-brand" : ""}`} />
    </button>
  );
}
