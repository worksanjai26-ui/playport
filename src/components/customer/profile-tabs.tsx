"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bookmark,
  Building2,
  CalendarCheck,
  Check,
  Film,
  Grid3X3,
  Heart,
  HelpCircle,
  LogOut,
  Settings,
  ShieldCheck,
} from "lucide-react";
import {
  BookingHistory,
  type RawProfileBooking,
} from "@/components/customer/booking-history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  CommunityPost,
  ExtendedProfileSettings,
  VenueSummary,
} from "@/types";

interface ProfileTabsProps {
  authenticated: boolean;
  roles: string[];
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
  authenticated,
  roles,
  bookings,
  userPosts,
  savedPosts,
  likedPosts,
  savedVenues,
  settings,
  onSaveSettings,
}: ProfileTabsProps) {
  const [tab, setTab] = useState<"bookings" | "posts" | "saved" | "settings">(
    "bookings"
  );
  const [localSettings, setLocalSettings] =
    useState<ExtendedProfileSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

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
      {/* Tab Selector */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-2xs">
        {[
          { key: "bookings" as const, label: "Bookings", icon: CalendarCheck },
          { key: "posts" as const, label: "Posts", icon: Grid3X3 },
          { key: "saved" as const, label: "Saved", icon: Bookmark },
          { key: "settings" as const, label: "Settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                active
                  ? "bg-[#09090B] text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-[#FF5500]" : ""}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Booking History */}
      {tab === "bookings" && (
        <BookingHistory bookings={bookings} authenticated={authenticated} />
      )}

      {/* 2. User Posts & Uploaded Reels */}
      {tab === "posts" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-extrabold uppercase text-[#09090B]">
              Posts &amp; Sports Reels
            </h2>
            <Link href="/community">
              <Button variant="accent" size="sm">
                <Film className="h-4 w-4" /> Share in Community
              </Button>
            </Link>
          </div>

          {userPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
              No uploaded highlights yet. Publish match clips or photos from the Community tab.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              {userPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/community?view=${post.post_type === "REEL" ? "reels" : "feed"}`}
                  className="group relative aspect-square overflow-hidden rounded-2xl bg-[#09090B]"
                >
                  <Image
                    src={post.thumbnail_url ?? post.media_url}
                    alt={post.caption}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute top-2.5 right-2.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {post.post_type}
                  </span>
                  <p className="absolute bottom-2.5 left-3 right-3 text-xs text-white line-clamp-2">
                    {post.caption}
                  </p>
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
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-extrabold uppercase text-[#09090B]">
              <Heart className="h-5 w-5 text-[#FF5500]" />
              Saved Arenas ({savedVenues.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {savedVenues.map((venue) => (
                <Link
                  key={venue.id}
                  href={`/venues/${venue.slug}`}
                  className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-3 hover:border-[#FF5500] transition-colors"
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
                    <p className="mt-1 truncate text-sm font-bold text-[#09090B]">
                      {venue.name}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {venue.locality} • {venue.pricing_label}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-2.5 font-display text-lg font-extrabold uppercase text-[#09090B]">
                Saved Community Clips ({savedPosts.length})
              </h3>
              <div className="space-y-2.5">
                {savedPosts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/community?view=${p.post_type === "REEL" ? "reels" : "feed"}`}
                    className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-3 hover:border-[#FF5500]"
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
                      <p className="text-xs font-bold text-[#09090B]">@{p.author_username}</p>
                      <p className="truncate text-xs text-zinc-500">{p.caption}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2.5 font-display text-lg font-extrabold uppercase text-[#09090B]">
                Liked Highlights ({likedPosts.length})
              </h3>
              <div className="space-y-2.5">
                {likedPosts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/community?view=${p.post_type === "REEL" ? "reels" : "feed"}`}
                    className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-3 hover:border-[#FF5500]"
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
                      <p className="text-xs font-bold text-[#09090B]">@{p.author_username}</p>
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
          <div className="rounded-3xl border border-zinc-200 bg-white p-5 space-y-4">
            <h2 className="font-display text-xl font-extrabold uppercase text-[#09090B]">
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
                          ? "bg-[#FF5500] text-white"
                          : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-[#FF5500]"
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
                          : "border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-[#09090B]"
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Notification & Privacy Toggles */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-zinc-200 bg-white p-5 space-y-3">
              <h3 className="font-display text-lg font-extrabold uppercase text-[#09090B]">
                Notification Preferences
              </h3>
              {[
                { key: "bookingAlerts" as const, label: "Slot lock & booking updates" },
                { key: "messageAlerts" as const, label: "Arena & player direct messages" },
                { key: "promoOffers" as const, label: "Weekend deals & promo passes" },
                { key: "communityActivity" as const, label: "Likes, comments & followers" },
              ].map((row) => (
                <label
                  key={row.key}
                  className="flex items-center justify-between gap-3 text-sm text-zinc-700 cursor-pointer"
                >
                  <span>{row.label}</span>
                  <input
                    type="checkbox"
                    checked={localSettings.notification_settings[row.key]}
                    onChange={(e) =>
                      setLocalSettings((prev) => ({
                        ...prev,
                        notification_settings: {
                          ...prev.notification_settings,
                          [row.key]: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-[#FF5500]"
                  />
                </label>
              ))}
            </div>

            <div className="rounded-3xl border border-zinc-200 bg-white p-5 space-y-3">
              <h3 className="font-display text-lg font-extrabold uppercase text-[#09090B]">
                Privacy Settings
              </h3>
              {[
                { key: "publicProfile" as const, label: "Public community athlete profile" },
                { key: "showOnlineStatus" as const, label: "Show active dot in Personal DMs" },
                { key: "allowDirectMessages" as const, label: "Allow 1-to-1 player DMs" },
              ].map((row) => (
                <label
                  key={row.key}
                  className="flex items-center justify-between gap-3 text-sm text-zinc-700 cursor-pointer"
                >
                  <span>{row.label}</span>
                  <input
                    type="checkbox"
                    checked={localSettings.privacy_settings[row.key]}
                    onChange={(e) =>
                      setLocalSettings((prev) => ({
                        ...prev,
                        privacy_settings: {
                          ...prev.privacy_settings,
                          [row.key]: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 accent-[#FF5500]"
                  />
                </label>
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

            <div className="flex flex-wrap gap-2">
              <Link href="/owner/dashboard">
                <Button variant="outline" size="sm">
                  <Building2 className="h-4 w-4 text-[#FF5500]" />
                  Partner Hub
                </Button>
              </Link>
              {roles.includes("ADMIN") && (
                <Link href="/admin/dashboard">
                  <Button variant="outline" size="sm">
                    <ShieldCheck className="h-4 w-4" />
                    Admin Console
                  </Button>
                </Link>
              )}
              <Link href="/messages">
                <Button variant="outline" size="sm">
                  <HelpCircle className="h-4 w-4 text-[#FF5500]" />
                  Arena Support
                </Button>
              </Link>
              {authenticated && (
                <form action="/api/auth/logout" method="post">
                  <Button type="submit" variant="default" size="sm">
                    <LogOut className="h-4 w-4" />
                    Log out
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
