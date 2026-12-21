"use client";

import { useState } from "react";
import { PostGrid, PostRows } from "@/components/customer/post-feed-viewer";
import { CreatePost } from "@/components/customer/create-post";
import { SPORT_CHOICES } from "@/lib/username";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CalendarCheck,
  Check,
  Grid3X3,
  Trash2,
} from "lucide-react";
import {
  BookingHistory,
  type RawProfileBooking,
} from "@/components/customer/booking-history";
import { Button } from "@/components/ui/button";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { UndoToast } from "@/components/ui/undo-toast";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { SavedVenueRow } from "@/components/customer/saved-venue-row";
import { removeSavedVenue, restoreSavedVenue, useSavedVenueIds } from "@/lib/saved-venues";

const sheetRow =
  "flex min-h-12 w-full items-center gap-3.5 rounded-xl px-3 text-[15px] font-semibold text-black hover:bg-zinc-100 cursor-pointer";
import { Switch } from "@/components/ui/switch";
import { ThemeSwitchRow } from "@/components/ui/theme-toggle";
import type {
  CommunityPost,
  ExtendedProfileSettings,
  VenueSummary,
} from "@/types";

export type ProfileTabKey = "bookings" | "posts" | "saved" | "settings";

interface ProfileTabsProps {
  tab: ProfileTabKey;
  onTabChange: (tab: ProfileTabKey) => void;
  authenticated: boolean;
  bookings: RawProfileBooking[];
  userPosts: CommunityPost[];
  savedPosts: CommunityPost[];
  likedPosts: CommunityPost[];
  savedVenues: VenueSummary[];
  settings: ExtendedProfileSettings;
  onSaveSettings: (next: ExtendedProfileSettings) => Promise<void>;
  authorName: string;
  onPostCreated: (post: CommunityPost) => void;
}


const AREA_CHOICES = [
  "Velachery",
  "Anna Nagar",
  "OMR",
  "Adyar",
  "T. Nagar",
  "Guindy",
  "Tambaram",
  "Bengaluru",
];

export function ProfileTabs({
  tab,
  onTabChange: setTab,
  authenticated,
  bookings,
  userPosts,
  savedPosts,
  likedPosts,
  savedVenues,
  settings,
  onSaveSettings,
  authorName,
  onPostCreated,
}: ProfileTabsProps) {
  const [localSettings, setLocalSettings] =
    useState<ExtendedProfileSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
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

  function toggleArrayItem(
    key: "favorite_sports" | "preferred_locations",
    val: string
  ) {
    setLocalSettings((prev) => {
      const current = prev[key];
      const next = current.includes(val)
        ? current.filter((item) => item !== val)
        : [...current, val];
      return { ...prev, [key]: next };
    });
  }

  async function savePreferences() {
    setSaving(true);
    try {
      await onSaveSettings(localSettings);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Tab bar (icons only). Settings opens from the three-dots menu. */}
      {tab === "settings" ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("bookings")}
            aria-label="Back to profile"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-zinc-100 cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5 text-black" />
          </button>
          <h2 className="text-lg font-bold text-black">Settings</h2>
        </div>
      ) : (
        <GlideTabs
          ariaLabel="Profile sections"
          iconOnly
          value={tab}
          onChange={setTab}
          items={[
            { key: "bookings", label: "Bookings", icon: CalendarCheck },
            { key: "posts", label: "Moments", icon: Grid3X3 },
            { key: "saved", label: "Saved", icon: Bookmark },
          ]}
        />
      )}

      {/* 1. Booking History */}
      {tab === "bookings" && (
        <BookingHistory bookings={bookings} authenticated={authenticated} />
      )}

      {/* 2. User Posts (Text & Photo): 3-column grid */}
      {tab === "posts" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-black">Moments</h2>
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
        <div className="min-w-0 space-y-6">
          <div className="min-w-0">
            <h2 className="mb-2.5 text-base font-bold text-black">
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
                <p className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-600 sm:col-span-2">
                  Nothing saved yet. Tap the bookmark on any arena to keep it here.
                </p>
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

          <div className="grid min-w-0 gap-6 md:grid-cols-2">
            <section className="min-w-0">
              <h3 className="mb-2.5 text-base font-bold text-black">Saved moments ({savedPosts.length})</h3>
              <PostRows posts={savedPosts} title="Saved moments" emptyText="Tap the bookmark on a moment to keep it here." />
            </section>
            <section className="min-w-0">
              <h3 className="mb-2.5 text-base font-bold text-black">Liked moments ({likedPosts.length})</h3>
              <PostRows posts={likedPosts} title="Liked moments" emptyText="Moments you like show up here." />
            </section>
          </div>
        </div>
      )}

      {/* 4. Sports Preferences, Notifications, Privacy & Account Actions */}
      {tab === "settings" && (
        <div className="space-y-5">
          {/* Sports Preferences */}
          <div className="rounded-3xl border border-black/10 bg-white p-5 space-y-4">
            <h2 className="font-display text-xl font-extrabold uppercase text-black">
              Favorite Sports &amp; Playing Zones
            </h2>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                Favorite Sports
              </p>
              <div className="flex flex-wrap gap-2">
                {SPORT_CHOICES.map((sport) => {
                  const active = localSettings.favorite_sports.includes(sport);
                  return (
                    <button
                      key={sport}
                      type="button"
                      onClick={() => toggleArrayItem("favorite_sports", sport)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? "bg-brand text-white"
                          : "border border-black/10 bg-zinc-50 text-zinc-700 hover:border-brand"
                      }`}
                    >
                      {sport}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-500">
                Preferred Locations
              </p>
              <div className="flex flex-wrap gap-2">
                {AREA_CHOICES.map((area) => {
                  const active = localSettings.preferred_locations.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleArrayItem("preferred_locations", area)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? "bg-[#09090B] text-white"
                          : "border border-black/10 bg-zinc-50 text-zinc-700 hover:border-black"
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Appearance */}
          <div className="rounded-3xl border border-black/10 bg-white p-5 space-y-3">
            <h3 className="font-display text-lg font-extrabold uppercase text-black">Appearance</h3>
            <ThemeSwitchRow />
          </div>

          {/* Notification & Privacy Toggles */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-black/10 bg-white p-5 space-y-3">
              <h3 className="font-display text-lg font-extrabold uppercase text-black">
                Notification Preferences
              </h3>
              {[
                { key: "bookingAlerts" as const, label: "Slot lock & booking updates" },
                { key: "messageAlerts" as const, label: "Arena & player direct messages" },
                { key: "promoOffers" as const, label: "Weekend deals & promo passes" },
                { key: "communityActivity" as const, label: "Likes, comments & followers" },
              ].map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-3 text-sm text-zinc-700">
                  <span id={`lbl-${row.key}`}>{row.label}</span>
                  <Switch
                    label={row.label}
                    checked={localSettings.notification_settings[row.key]}
                    onChange={(next) =>
                      setLocalSettings((prev) => ({
                        ...prev,
                        notification_settings: { ...prev.notification_settings, [row.key]: next },
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-black/10 bg-white p-5 space-y-3">
              <h3 className="font-display text-lg font-extrabold uppercase text-black">
                Privacy Settings
              </h3>
              {[
                { key: "publicProfile" as const, label: "Public community athlete profile" },
                { key: "showOnlineStatus" as const, label: "Show active dot in Personal DMs" },
                { key: "allowDirectMessages" as const, label: "Allow 1-to-1 player DMs" },
              ].map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-3 text-sm text-zinc-700">
                  <span id={`lbl-${row.key}`}>{row.label}</span>
                  <Switch
                    label={row.label}
                    checked={localSettings.privacy_settings[row.key]}
                    onChange={(next) =>
                      setLocalSettings((prev) => ({
                        ...prev,
                        privacy_settings: { ...prev.privacy_settings, [row.key]: next },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="accent"
              onClick={savePreferences}
              disabled={saving}
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4" /> Preferences Saved
                </>
              ) : saving ? (
                "Saving..."
              ) : (
                "Save Preferences"
              )}
            </Button>
          </div>
        </div>
      )}
      <BottomSheet open={venueOptions !== null} onClose={closeVenueOptions} title={venueOptions?.name ?? "Saved arena"}>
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
