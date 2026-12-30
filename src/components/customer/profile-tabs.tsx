"use client";

import { useState } from "react";
import { PostGrid, PostRows } from "@/components/customer/post-feed-viewer";
import { CreatePost } from "@/components/customer/create-post";
import Link from "next/link";
import {
  Bookmark,
  CalendarCheck,
  Grid3X3,
  Trash2,
  Users,
} from "lucide-react";
import { GameCard } from "@/components/customer/game-card";
import { EmptyState } from "@/components/ui/empty-state";
import { useMyPosts } from "@/hooks/use-my-posts";
import type { BookingInvite } from "@/lib/invites";
import {
  BookingHistory,
  type RawProfileBooking,
} from "@/components/customer/booking-history";
import { MomentsEmpty, SavedArenasEmpty } from "@/components/customer/saved-empty";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { UndoToast } from "@/components/ui/undo-toast";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { SavedVenueRow } from "@/components/customer/saved-venue-row";
import { removeSavedVenue, restoreSavedVenue, useSavedVenueIds } from "@/lib/saved-venues";

const sheetRow =
  "flex min-h-12 w-full items-center gap-3.5 rounded-full px-3 text-[15px] font-semibold text-black hover:bg-zinc-100 cursor-pointer";
import type {
  CommunityPost,
  ExtendedProfileSettings,
  Game,
  VenueSummary,
} from "@/types";

export type ProfileTabKey = "bookings" | "games" | "posts" | "saved";

interface ProfileTabsProps {
  tab: ProfileTabKey;
  onTabChange: (tab: ProfileTabKey) => void;
  authenticated: boolean;
  bookings: RawProfileBooking[];
  invites: Record<string, BookingInvite>;
  /** Games you host or have joined. */
  games: Game[];
  userPosts: CommunityPost[];
  savedPosts: CommunityPost[];
  likedPosts: CommunityPost[];
  savedVenues: VenueSummary[];
  settings: ExtendedProfileSettings;
  authorName: string;
  onPostCreated: (post: CommunityPost) => void;
}



export function ProfileTabs({
  tab,
  onTabChange: setTab,
  authenticated,
  bookings,
  invites,
  games,
  userPosts,
  savedPosts: savedBefore,
  likedPosts: likedBefore,
  savedVenues,
  settings,
  authorName,
  onPostCreated,
}: ProfileTabsProps) {
  const savedPosts = useMyPosts(savedBefore, "SAVE");
  const likedPosts = useMyPosts(likedBefore, "LIKE");
  // Saved arenas are the ones bookmarked on this device, newest first.
  const savedIds = useSavedVenueIds();
  const savedList = savedIds
    .map((id) => savedVenues.find((v) => v.id === id))
    .filter((v): v is VenueSummary => Boolean(v));
  const [collapsingVenue, setCollapsingVenue] = useState<string | null>(null);
  const [removedVenue, setRemovedVenue] = useState<{ venue: VenueSummary; index: number } | null>(null);
  const [venueOptions, setVenueOptions] = useState<VenueSummary | null>(null);
  const closeVenueOptions = () => setVenueOptions(null);

  function removeVenue(venue: VenueSummary) {
    const index = savedIds.indexOf(venue.id);
    setCollapsingVenue(venue.id);
    setTimeout(() => {
      removeSavedVenue(venue.id);
      setCollapsingVenue(null);
      setRemovedVenue({ venue, index });
    }, 220);
  }

  return (
    <div className="space-y-4">
      {/* Tab bar (icons only). Settings has its own page. */}
        <GlideTabs
          ariaLabel="Profile sections"
          iconOnly
          value={tab}
          onChange={setTab}
          items={[
            { key: "bookings", label: "Bookings", icon: CalendarCheck },
            { key: "games", label: "Games", icon: Users },
            { key: "posts", label: "Moments", icon: Grid3X3 },
            { key: "saved", label: "Saved", icon: Bookmark },
          ]}
        />

      {/* 1. Booking History */}
      {tab === "bookings" && (
        <BookingHistory bookings={bookings} authenticated={authenticated} invites={invites} />
      )}

      {tab === "games" && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-black">Games</h2>
          {games.length > 0 ? (
            <ul className="space-y-3">
              {games.map((g) => (
                <li key={g.id}>
                  <GameCard game={g} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Users}
              title="No games yet"
              body="Invite players from a paid booking, or join someone else's game. It shows up here."
              action={{ label: "See open games", href: "/community" }}
            />
          )}
        </div>
      )}

      {/* 2. User Posts (Text & Photo): 3-column grid */}
      {tab === "posts" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-black">Moments</h2>
            {/* Opens the upload form right here, no trip to Community. */}
            <CreatePost
              venues={savedVenues}
              authorName={authorName}
              authorUsername={settings.username}
              onCreated={onPostCreated}
              label="New moment"
            />
          </div>

          <PostGrid
            posts={userPosts}
            title="Moments"
            subtitle={`@${settings.username}`}
            emptyText="No moments yet. Tap New moment to share your first photo."
          />
        </div>
      )}

      {/* 3. Saved & Liked Content + Saved Arenas */}
      {tab === "saved" && (
        <div className="min-w-0 space-y-10">
          <div className="min-w-0">
            <h2 className="mb-3 text-lg font-bold text-black">
              Saved arenas ({savedList.length})
            </h2>
            {savedList.length > 0 && (
              <p className="-mt-1 mb-3 text-xs text-zinc-600">
                <span className="md:hidden">Press and hold an arena to remove it.</span>
                <span className="hidden md:inline">Use ••• to remove an arena.</span>
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2 [&>*]:min-w-0">
              {savedList.length === 0 && (
                <SavedArenasEmpty />
              )}
              {savedList.map((venue) => (
                <SavedVenueRow
                  key={venue.id}
                  venue={venue}
                  collapsing={collapsingVenue === venue.id}
                  onOptions={() => setVenueOptions(venue)}
                />
              ))}
            </div>
          </div>

          <div className="grid min-w-0 gap-10 md:grid-cols-2">
            <section className="min-w-0">
              <h2 className="mb-3 text-lg font-bold text-black">Saved moments ({savedPosts.length})</h2>
              <PostRows posts={savedPosts} title="Saved moments" emptyText={<MomentsEmpty kind="saved" />} />
            </section>
            <section className="min-w-0">
              <h2 className="mb-3 text-lg font-bold text-black">Liked moments ({likedPosts.length})</h2>
              <PostRows posts={likedPosts} title="Liked moments" emptyText={<MomentsEmpty kind="liked" />} />
            </section>
          </div>
        </div>
      )}

      <BottomSheet open={venueOptions !== null} onClose={closeVenueOptions} closeInstantly title={venueOptions?.name ?? "Saved arena"}>
        {venueOptions && (
          <ul className="-mx-2 pb-2">
            <li>
              <Link href={`/venues/${venueOptions.slug}`} className={sheetRow} onClick={closeVenueOptions}>
                <CalendarCheck className="h-5 w-5" /> Book a slot
              </Link>
            </li>
            <li className="my-1 border-t border-black/5" aria-hidden />
            <li>
              <button
                type="button"
                className={`${sheetRow} text-red-700`}
                onClick={() => {
                  const v = venueOptions;
                  setVenueOptions(null);
                  window.setTimeout(() => removeVenue(v), 120);
                }}
              >
                <Trash2 className="h-5 w-5" /> Remove from saved
              </button>
            </li>
          </ul>
        )}
      </BottomSheet>
      {removedVenue && (
        <UndoToast
          message={`${removedVenue.venue.name} removed from saved`}
          onUndo={() => {
            const { venue, index } = removedVenue;
            restoreSavedVenue(venue.id, index);
            setRemovedVenue(null);
          }}
          onExpire={() => setRemovedVenue(null)}
        />
      )}
    </div>
  );
}
