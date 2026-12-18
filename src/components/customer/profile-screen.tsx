"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Edit3, MapPin, User, X } from "lucide-react";
import {
  ProfileTabs,
} from "@/components/customer/profile-tabs";
import type { RawProfileBooking } from "@/components/customer/booking-history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  CommunityPost,
  ExtendedProfileSettings,
  VenueSummary,
} from "@/types";

interface ProfileScreenProps {
  authenticated: boolean;
  fullName: string;
  email: string;
  roles: string[];
  initialSettings: ExtendedProfileSettings;
  bookings: RawProfileBooking[];
  posts: CommunityPost[];
  savedVenues: VenueSummary[];
}

export function ProfileScreen({
  authenticated,
  fullName: initialFullName,
  email,
  roles,
  initialSettings,
  bookings,
  posts,
  savedVenues,
}: ProfileScreenProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [settings, setSettings] = useState<ExtendedProfileSettings>(initialSettings);
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState(initialFullName);
  const [draftUsername, setDraftUsername] = useState(initialSettings.username);
  const [draftBio, setDraftBio] = useState(initialSettings.bio);
  const [draftLocation, setDraftLocation] = useState(initialSettings.location);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const userPosts = posts.slice(0, 3);
  const savedPosts = posts.filter((p) => p.saved_by_me);
  const likedPosts = posts.filter((p) => p.liked_by_me);

  async function saveSettings(next: ExtendedProfileSettings, updatedName?: string) {
    setStatusMsg(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: updatedName ?? fullName,
        username: next.username,
        bio: next.bio,
        location: next.location,
        favoriteSports: next.favorite_sports,
        preferredLocations: next.preferred_locations,
        notificationSettings: next.notification_settings,
        privacySettings: next.privacy_settings,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error ?? "Unable to update profile");
      return;
    }
    setSettings(next);
    if (updatedName) setFullName(updatedName);
    setStatusMsg(
      data.persisted
        ? "Profile saved to PlayPort database."
        : "Profile updated in current preview session."
    );
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(
        {
          ...settings,
          username: draftUsername.trim(),
          bio: draftBio.trim(),
          location: draftLocation.trim(),
        },
        draftName.trim()
      );
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {/* Unified Profile Header */}
      <div className="rounded-3xl border border-zinc-200 bg-white p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-[#09090B] text-[#FF5500] ring-2 ring-[#FF5500]">
              {authenticated ? (
                <Image
                  src="/images/athletes/football-kick.jpg"
                  alt={fullName}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <User className="h-9 w-9" />
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl font-black uppercase text-[#09090B]">
                  {fullName}
                </h1>
                {roles.map((r) => (
                  <Badge key={r} variant="accent">
                    {r}
                  </Badge>
                ))}
              </div>
              <p className="text-sm font-semibold text-zinc-500">
                @{settings.username}
                {email ? ` • ${email}` : ""}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
                <MapPin className="h-3.5 w-3.5 text-[#FF5500]" />
                {settings.location}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
            >
              <Edit3 className="h-4 w-4 text-[#FF5500]" />
              Edit Profile
            </Button>

            {!authenticated ? (
              <Link href="/login">
                <Button variant="accent" size="sm">
                  Sign In
                </Button>
              </Link>
            ) : (
              <form action="/api/auth/logout" method="post">
                <Button type="submit" variant="default" size="sm">
                  Log out
                </Button>
              </form>
            )}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-700">{settings.bio}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {settings.favorite_sports.map((sport) => (
            <Badge key={sport} variant="default">
              {sport}
            </Badge>
          ))}
        </div>

        {/* Social Stats Strip */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-zinc-100 pt-4 text-center">
          <div>
            <p className="font-display text-2xl font-black text-[#09090B] tabular-nums">
              {userPosts.length}
            </p>
            <p className="text-xs font-semibold text-zinc-500">Posts</p>
          </div>
          <div>
            <p className="font-display text-2xl font-black text-[#FF5500] tabular-nums">
              128
            </p>
            <p className="text-xs font-semibold text-zinc-500">Followers</p>
          </div>
          <div>
            <p className="font-display text-2xl font-black text-[#09090B] tabular-nums">
              94
            </p>
            <p className="text-xs font-semibold text-zinc-500">Following</p>
          </div>
        </div>

        {statusMsg && (
          <p className="mt-3 rounded-xl bg-orange-50 px-3 py-2 text-xs font-semibold text-[#09090B]">
            {statusMsg}
          </p>
        )}
      </div>

      {/* Tabs: Bookings | Posts & Reels | Saved & Liked | Settings */}
      <ProfileTabs
        authenticated={authenticated}
        roles={roles}
        bookings={bookings}
        userPosts={userPosts}
        savedPosts={savedPosts}
        likedPosts={likedPosts}
        savedVenues={savedVenues}
        settings={settings}
        onSaveSettings={(next) => saveSettings(next)}
      />

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 text-[#09090B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
              <h2 className="font-display text-2xl font-black uppercase">
                Edit Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close edit profile"
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Full Name
                </label>
                <Input
                  required
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Username
                </label>
                <Input
                  required
                  value={draftUsername}
                  onChange={(e) => setDraftUsername(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Location
                </label>
                <Input
                  required
                  value={draftLocation}
                  onChange={(e) => setDraftLocation(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 p-3 text-sm focus:border-[#FF5500] focus:outline-none"
                />
              </div>
              <Button
                type="submit"
                variant="accent"
                size="lg"
                disabled={saving}
                className="w-full font-bold"
              >
                {saving ? "Saving..." : "Save Profile"}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
