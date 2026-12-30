"use client";

import { useState } from "react";
import { isFollowing, noteCountsOld, noteFollow } from "@/lib/my-changes";

/** Follow / Following toggle. Saves in the background; the button flips at once. */
export function FollowButton({
  userId,
  initialFollowing = false,
  onChange,
  className = "",
}: {
  userId: string;
  initialFollowing?: boolean;
  onChange?: (following: boolean) => void;
  className?: string;
}) {
  const [following, setFollowing] = useState(() => isFollowing(userId, initialFollowing));

  function toggle(e: React.MouseEvent) {
    // Rows are links to the profile: tapping Follow must not open it.
    e.preventDefault();
    e.stopPropagation();
    const next = !following;
    setFollowing(next);
    onChange?.(next);
    noteFollow(userId, next);
    fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "TOGGLE_FOLLOW", targetUserId: userId, follow: next }),
    }).then(noteCountsOld, () => {});
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={following}
      className={`inline-flex h-9 min-w-[96px] shrink-0 items-center justify-center rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer ${
        following
          ? "bg-zinc-100 text-black hover:bg-zinc-200"
          : "bg-brand text-white hover:bg-brand-hover"
      } ${className}`}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
