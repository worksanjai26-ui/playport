"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  CalendarCheck,
  Check,
  Clapperboard,
  Film,
  Grid3X3,
  Heart,
  Trash2,
} from "lucide-react";
import {
  BookingHistory,
  type RawProfileBooking,
} from "@/components/customer/booking-history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { UndoToast } from "@/components/ui/undo-toast";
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
}

const SPORT_CHOICES = [
  "Football",
  "Cricket",
  "Badminton",
  "Tennis",
  "Basketball",
  "Swimming",
  "Volleyball",
  "Table Tennis",
  "Pickleball",
  "Esports",
  "Gym & Fitness",
  "Bowling",
];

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
}: ProfileTabsProps) {
  const [localSettings, setLocalSettings] =
    useState<ExtendedProfileSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [savedList, setSavedList] = useState(savedVenues);
  const [collapsingVenue, setCollapsingVenue] = useState<string | null>(null);
  const [removedVenue, setRemovedVenue] = useState<{ venue: VenueSummary; index: number } | null>(null);

  function removeSavedVenue(id: string) {
    const index = savedList.findIndex((v) => v.id === id);
    if (index < 0) return;
    const venue = savedList[index];
    setCollapsingVenue(id);
    setTimeout(() => {
      setSavedList((prev) => prev.filter((v) => v.id !== id));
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
            { key: "posts", label: "Posts & reels", icon: Grid3X3 },
            { key: "saved", label: "Saved", icon: Bookmark },
          ]}
        />
      )}

      {/* 1. Booking History */}
      {tab === "bookings" && (
        <BookingHistory bookings={bookings} authenticated={authenticated} />
      )}

      {/* 2. User Posts & Reels: 3-column grid like a social profile */}
      {tab === "posts" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-black">Posts &amp; reels</h2>
            <Link href="/community">
              <Button variant="accent" size="sm">
                <Film className="h-4 w-4" /> Share
              </Button>
            </Link>
          </div>

          {userPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
              No posts yet. Share match clips or photos from the Community tab.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1 overflow-hidden rounded-xl">
              {userPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/community?view=${post.post_type === "REEL" ? "reels" : "feed"}`}
                  aria-label={post.caption}
                  className="group relative aspect-square overflow-hidden bg-[#09090B]"
                >
                  <Image
                    src={post.thumbnail_url ?? post.media_url}
                    alt={post.caption}
                    fill
                    sizes="(max-width: 768px) 33vw, 240px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  {post.post_type === "REEL" && (
                    <Clapperboard className="absolute top-1.5 right-1.5 h-4 w-4 text-white drop-shadow" />
                  )}
                  <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 text-[11px] font-semibold text-white drop-shadow">
                    <Heart className="h-3 w-3 fill-white" />
                    {post.likes_count}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Saved & Liked Content + Saved Arenas */}
      {tab === "saved" && (
        <div className="space-y-6">
          <div>
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-extrabold uppercase text-black">
              <Heart className="h-5 w-5 text-brand" />
              Saved arenas ({savedList.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {savedList.length === 0 && (
                <p className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-600 sm:col-span-2">
                  Nothing saved yet. Tap the bookmark on any venue to keep it here for quick booking.
                </p>
              )}
              {savedList.map((venue) => (
                <div key={venue.id} className="collapse-row" data-collapsed={collapsingVenue === venue.id}>
                <div className="flex items-stretch gap-1.5">
                <Link
                  href={`/venues/${venue.slug}`}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-black/10 bg-white p-3 hover:border-brand transition-colors"
                >
                  <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-[#09090B]">
                    <Image
                      src={venue.primary_image_url}
                      alt={venue.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Badge variant="default" className="text-[10px]">
                      {venue.category_name}
                    </Badge>
                    <p className="mt-1 truncate text-sm font-bold text-black">
                      {venue.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {venue.locality} • {venue.pricing_label}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => removeSavedVenue(venue.id)}
                  aria-label={`Remove ${venue.name} from saved`}
                  title="Remove from saved"
                  className="flex w-10 shrink-0 items-center justify-center rounded-2xl text-zinc-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-2.5 font-display text-lg font-extrabold uppercase text-black">
                Saved Community Clips ({savedPosts.length})
              </h3>
              <div className="space-y-2.5">
                {savedPosts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/community?view=${p.post_type === "REEL" ? "reels" : "feed"}`}
                    className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-3 hover:border-brand"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                      <Image
                        src={p.thumbnail_url ?? p.media_url}
                        alt={p.caption}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-black">@{p.author_username}</p>
                      <p className="truncate text-xs text-zinc-500">{p.caption}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 font-display text-lg font-extrabold uppercase text-black">
                Liked Highlights ({likedPosts.length})
              </h3>
              <div className="space-y-2.5">
                {likedPosts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/community?view=${p.post_type === "REEL" ? "reels" : "feed"}`}
                    className="flex items-center gap-3 rounded-2xl border border-black/10 bg-white p-3 hover:border-brand"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-900">
                      <Image
                        src={p.thumbnail_url ?? p.media_url}
                        alt={p.caption}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-black">@{p.author_username}</p>
                      <p className="truncate text-xs text-zinc-500">{p.caption}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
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
      {removedVenue && (
        <UndoToast
          message={`${removedVenue.venue.name} removed from saved`}
          onUndo={() => {
            const { venue, index } = removedVenue;
            setSavedList((prev) => [...prev.slice(0, index), venue, ...prev.slice(index)]);
            setRemovedVenue(null);
          }}
          onExpire={() => setRemovedVenue(null)}
        />
      )}
    </div>
  );
}
