"use client";

import { uploadWithProgress, type UploadProgress } from "@/lib/upload";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PhotoCropper } from "@/components/ui/photo-cropper";
import Image from "next/image";
import Link from "next/link";
import {
  Camera,
  Edit3,
  ImageMinus,
  MapPin,
  MoreHorizontal,
  Settings,
  Share,
  User,
  X,
} from "lucide-react";
import { ProfileTabs, type ProfileTabKey } from "@/components/customer/profile-tabs";
import { MenuPopover, menuItemClass } from "@/components/ui/menu-popover";
import type { RawProfileBooking } from "@/components/customer/booking-history";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ExpandableText } from "@/components/ui/expandable-text";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import type {
  CommunityPost,
  ExtendedProfileSettings,
  VenueSummary,
} from "@/types";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";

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
    if (hash === "#saved") setTab("saved");
    if (hash === "#bookings") setTab("bookings");
  }
  useEffect(() => {
    // Old links to /profile#settings go to the Settings page.
    if (hash === "#settings") {
      window.location.replace("/settings");
      return;
    }
    if (!["#saved", "#bookings"].includes(hash)) return;
    history.replaceState(history.state, "", window.location.pathname);
    window.dispatchEvent(new Event("hashchange"));
    document.getElementById("profile-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const [fullName, setFullName] = useState(initialFullName);
  // New moments posted from the profile show up here straight away.
  const [myPosts, setMyPosts] = useState(userPosts);
  const [settings, setSettings] = useState<ExtendedProfileSettings>(initialSettings);
  const [editOpen, setEditOpen] = useState(false);
  useHideBottomNav(editOpen);
  const [draftName, setDraftName] = useState(initialFullName);
  const [draftUsername, setDraftUsername] = useState(initialSettings.username);
  const [draftBio, setDraftBio] = useState(initialSettings.bio);
  const [draftLocation, setDraftLocation] = useState(initialSettings.location);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(initialSettings.avatar_url ?? avatarUrl);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [cropSrc, setCropSrc] = useState<string | null>(null);

  // A short note that fades out by itself.
  useEffect(() => {
    if (!statusMsg) return;
    const t = setTimeout(() => setStatusMsg(null), 3000);
    return () => clearTimeout(t);
  }, [statusMsg]);

  /** Picking a photo opens the adjuster first; the upload happens after "Use photo". */
  function onPickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatusMsg("Choose a photo (JPG, PNG or WebP).");
      return;
    }
    setStatusMsg(null);
    setCropSrc(URL.createObjectURL(file));
  }

  function closeCropper() {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
  }

  async function uploadCropped(blob: Blob) {
    setPhotoBusy(true);
    try {
      const up = await uploadWithProgress(new File([blob], blob.type === "image/webp" ? "avatar.webp" : "avatar.jpg", { type: blob.type || "image/jpeg" }), setUploadProgress);
      const upData = up.data;
      if (!up.ok || !upData.url) {
        setStatusMsg(upData.error ?? "Couldn't upload that photo. Try another.");
        return;
      }
      if (await saveSettings({ ...settings, avatar_url: upData.url })) {
        setPhoto(upData.url);
        setStatusMsg("Profile photo updated");
      }
    } catch {
      setStatusMsg("Couldn't upload that photo. Check your connection and try again.");
    } finally {
      setPhotoBusy(false);
      setUploadProgress(null);
      closeCropper();
    }
  }

  async function removePhoto() {
    if (await saveSettings({ ...settings, avatar_url: null })) {
      setPhoto(null);
      setStatusMsg("Profile photo removed");
    }
  }

  // Share the public page others can open, not your private /profile:
  // to people on PlayPort first, other apps below.
  const [shareItem, setShareItem] = useState<ShareItem | null>(null);
  function shareProfile() {
    setShareItem({
      title: "Share profile",
      text: `${fullName} on PlayPort`,
      path: `/community/users/${encodeURIComponent(settings.username)}`,
    });
  }

  async function saveSettings(next: ExtendedProfileSettings, updatedName?: string): Promise<boolean> {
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
        avatarUrl: next.avatar_url ?? null,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error ?? "Couldn't save your profile. Try again.");
      return false;
    }
    setSettings(next);
    if (updatedName) setFullName(updatedName);
    setStatusMsg("Profile saved.");
    return true;
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const ok = await saveSettings(
        {
          ...settings,
          username: draftUsername.trim().replace(/^@+/, "").toLowerCase(),
          bio: draftBio.trim(),
          location: draftLocation.trim(),
        },
        draftName.trim()
      );
      if (ok) setEditOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-6 sm:py-8 space-y-4">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={setStatusMsg} />
      {/* Profile header (centred): photo on top, then name, @username, location,
          bio, sports and counts. Edit / photo / share live in the ••• menu. */}
      <section className="relative rounded-2xl border border-black/10 bg-white px-4 pt-4 pb-4 text-center shadow-2xs sm:px-8">
        <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={onPickPhoto} />
        <div className="absolute top-2 right-2">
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
          <MenuPopover open={menuOpen} onClose={closeMenu} anchorRef={menuButtonRef} label="Profile options">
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
            <button
              type="button"
              role="menuitem"
              className={menuItemClass}
              onClick={() => {
                closeMenu();
                fileRef.current?.click();
              }}
            >
              <Camera className="h-4.5 w-4.5" /> {photo ? "Change photo" : "Add photo"}
            </button>
            {photo && (
              <button
                type="button"
                role="menuitem"
                className={menuItemClass}
                onClick={() => {
                  closeMenu();
                  void removePhoto();
                }}
              >
                <ImageMinus className="h-4.5 w-4.5" /> Remove photo
              </button>
            )}
            {authenticated && (
              <button
                type="button"
                role="menuitem"
                className={menuItemClass}
                onClick={() => {
                  closeMenu();
                  void shareProfile();
                }}
              >
                <Share className="h-4.5 w-4.5" /> Share profile
              </button>
            )}
            <Link href="/settings" role="menuitem" className={menuItemClass} onClick={closeMenu}>
              <Settings className="h-4.5 w-4.5" /> Settings
            </Link>
          </MenuPopover>
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={photoBusy}
          aria-label={photo ? "Change profile photo" : "Add profile photo"}
          className="relative mx-auto block h-20 w-20 cursor-pointer rounded-full"
        >
          <span className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-brand ring-2 ring-brand ring-offset-2">
            {photo ? (
              <Image src={photo} alt="" fill sizes="80px" unoptimized className="object-cover" />
            ) : authenticated ? (
              <span className="text-2xl font-bold text-white">{fullName.trim().charAt(0).toUpperCase()}</span>
            ) : (
              <User className="h-8 w-8 text-brand" />
            )}
            {photoBusy && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
              </span>
            )}
          </span>
          <span className="absolute -right-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white ring-2 ring-white">
            <Camera className="h-3.5 w-3.5" />
          </span>
        </button>

        <h1 className="mt-2.5 text-lg font-bold leading-tight text-black">{fullName}</h1>
        <p className="text-sm font-medium text-zinc-500">@{settings.username}</p>
        {settings.location && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
            <MapPin className="h-3.5 w-3.5 text-brand" />
            {settings.location}
          </p>
        )}

        {settings.bio && (
          <div className="mx-auto mt-2 max-w-md">
            <ExpandableText text={settings.bio} lines={3} className="text-sm leading-relaxed text-zinc-700" />
          </div>
        )}

        {settings.favorite_sports.length > 0 && (
          <ul className="mt-2 flex flex-wrap justify-center gap-1.5" aria-label="Sports">
            {settings.favorite_sports.map((sport) => (
              <li key={sport} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-black">
                {sport}
              </li>
            ))}
          </ul>
        )}

        <dl className="mx-auto mt-3 grid max-w-sm grid-cols-3 border-t border-black/5 pt-3">
          {[
            { label: "Moments", value: myPosts.length },
            { label: "Followers", value: followers },
            { label: "Following", value: following },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="text-xs font-medium text-zinc-500">{stat.label}</dt>
              <dd className="text-lg font-bold text-black tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>

        {!authenticated && (
          <Link href="/login" className="mx-auto mt-3 block max-w-sm">
            <Button variant="accent" size="sm" className="w-full">
              Sign in
            </Button>
          </Link>
        )}

        {statusMsg && (
          <p
            role="status"
            aria-live="polite"
            className="animate-toast-in fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit max-w-[calc(100%-2rem)] rounded-full bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lg md:bottom-8"
          >
            {statusMsg}
          </p>
        )}
        {cropSrc && (
          <PhotoCropper src={cropSrc} busy={photoBusy} progress={uploadProgress} onCancel={closeCropper} onDone={uploadCropped} />
        )}
      </section>

      <div id="profile-tabs" className="scroll-mt-20" />
      <ProfileTabs
        tab={tab}
        onTabChange={setTab}
        authenticated={authenticated}
        bookings={bookings}
        userPosts={myPosts}
        authorName={fullName}
        onPostCreated={(post) => setMyPosts((prev) => [post, ...prev])}
        savedPosts={savedPosts}
        likedPosts={likedPosts}
        savedVenues={savedVenues}
        settings={settings}
      />


      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="sheet-backdrop m-0! fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center p-0 sm:p-4">
          <div className="sheet-panel relative w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-6 text-black shadow-2xl">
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
                loading={saving}
                className="w-full font-bold"
              >
                {saving ? "Saving profile…" : "Save profile"}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
