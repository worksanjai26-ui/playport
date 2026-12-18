"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Edit3,
  MapPin,
  MoreHorizontal,
  Share2,
  User,
  X,
} from "lucide-react";
import { ProfileTabs, type ProfileTabKey } from "@/components/customer/profile-tabs";
import { MenuPopover, menuItemClass } from "@/components/ui/menu-popover";
import type { RawProfileBooking } from "@/components/customer/booking-history";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import type {
  CommunityPost,
  ExtendedProfileSettings,
  VenueSummary,
} from "@/types";

interface ProfileScreenProps {
  authenticated: boolean;
  /** Showing the sample demo player (demo mode), not a real account. */
  demo: boolean;
  fullName: string;
  avatarUrl: string | null;
  roles: string[];
  initialSettings: ExtendedProfileSettings;
  bookings: RawProfileBooking[];
  userPosts: CommunityPost[];
  savedPosts: CommunityPost[];
  likedPosts: CommunityPost[];
  savedVenues: VenueSummary[];
  followers: number;
  following: number;
}

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function ProfileScreen({
  authenticated,
  fullName: initialFullName,
  avatarUrl,
  initialSettings,
  bookings,
  userPosts,
  savedPosts,
  likedPosts,
  savedVenues,
  followers,
  following,
}: ProfileScreenProps) {
  const [tab, setTab] = useState<ProfileTabKey>("bookings");
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const [seenHash, setSeenHash] = useState("");
  if (hash !== seenHash) {
    setSeenHash(hash);
    if (hash === "#settings") setTab("settings");
    if (hash === "#saved") setTab("saved");
    if (hash === "#bookings") setTab("bookings");
  }
  useEffect(() => {
    if (!["#settings", "#saved", "#bookings"].includes(hash)) return;
    history.replaceState(history.state, "", window.location.pathname);
    window.dispatchEvent(new Event("hashchange"));
    document.getElementById("profile-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const [fullName, setFullName] = useState(initialFullName);
  const [settings, setSettings] = useState<ExtendedProfileSettings>(initialSettings);
  const [editOpen, setEditOpen] = useState(false);
  useHideBottomNav(editOpen);
  const [draftName, setDraftName] = useState(initialFullName);
  const [draftUsername, setDraftUsername] = useState(initialSettings.username);
  const [draftBio, setDraftBio] = useState(initialSettings.bio);
  const [draftLocation, setDraftLocation] = useState(initialSettings.location);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function shareProfile() {
    const url = `${window.location.origin}/profile`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${fullName} on PlayPort`, url });
      } else {
        await navigator.clipboard.writeText(url);
        setStatusMsg("Profile link copied.");
      }
    } catch {
      // Share sheet dismissed
    }
  }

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
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8 space-y-4">
      {/* Profile header: avatar, name, @username, location, bio, sports, stats */}
      <section className="relative rounded-2xl border border-black/10 bg-white px-4 pt-5 pb-5 text-center shadow-2xs sm:px-8">
        <div className="absolute top-3 right-3">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Profile options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="flex h-11 w-11 items-center justify-center rounded-full text-black hover:bg-zinc-100 cursor-pointer"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
          <MenuPopover
            open={menuOpen}
            onClose={closeMenu}
            anchorRef={menuButtonRef}
            label="Profile options"
          >
            <button
              type="button"
              role="menuitem"
              className={menuItemClass}
              onClick={() => {
                setEditOpen(true);
                closeMenu();
              }}
            >
              <Edit3 className="h-4.5 w-4.5" /> Edit profile
            </button>
          </MenuPopover>
        </div>

        <div className="relative mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#09090B] text-brand ring-2 ring-brand ring-offset-2">
          {avatarUrl ? (
            <Image src={avatarUrl} alt={fullName} fill sizes="96px" className="object-cover" />
          ) : authenticated ? (
            <span className="text-3xl font-bold text-white">
              {fullName.trim().charAt(0).toUpperCase()}
            </span>
          ) : (
            <User className="h-10 w-10" />
          )}
        </div>

        <h1 className="mt-3 text-xl font-bold text-black">{fullName}</h1>
        <p className="text-sm font-medium text-zinc-500">@{settings.username}</p>
        <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
          <MapPin className="h-3.5 w-3.5" />
          {settings.location}
        </p>

        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-700">
          {settings.bio}
        </p>

        {settings.favorite_sports.length > 0 && (
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {settings.favorite_sports.map((sport) => (
              <span
                key={sport}
                className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-black"
              >
                {sport}
              </span>
            ))}
          </div>
        )}

        <div className="mx-auto mt-4 grid max-w-sm grid-cols-3 border-t border-black/5 pt-4">
          {[
            { label: "Posts", value: userPosts.length },
            { label: "Followers", value: followers },
            { label: "Following", value: following },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-xl font-bold text-black tabular-nums">{stat.value}</p>
              <p className="text-xs font-medium text-zinc-500">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-4 flex max-w-sm gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => setEditOpen(true)}
          >
            <Edit3 className="h-4 w-4" />
            Edit profile
          </Button>
          {authenticated ? (
            <Button type="button" variant="outline" size="sm" className="flex-1" onClick={shareProfile}>
              <Share2 className="h-4 w-4" />
              Share profile
            </Button>
          ) : (
            <Link href="/login" className="flex-1">
              <Button variant="accent" size="sm" className="w-full">
                Sign in
              </Button>
            </Link>
          )}
        </div>

        {statusMsg && (
          <p className="mt-3 rounded-xl bg-brand-tint px-3 py-2 text-xs font-semibold text-black">
            {statusMsg}
          </p>
        )}
      </section>

      <div id="profile-tabs" className="scroll-mt-20" />
      <ProfileTabs
        tab={tab}
        onTabChange={setTab}
        authenticated={authenticated}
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
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 text-black shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <h2 className="font-display text-2xl font-extrabold uppercase">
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
                  className="w-full rounded-xl border border-black/10 p-3 text-sm focus:border-brand focus:outline-none"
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
