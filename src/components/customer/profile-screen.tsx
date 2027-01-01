"use client";

import { uploadWithProgress, type UploadProgress } from "@/lib/upload";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { PhotoCropper, PhotoPicker } from "@/components/ui/lazy-photo";
import { PhotoZoom } from "@/components/ui/photo-zoom";
import type { PickedPhoto } from "@/components/ui/photo-picker";
import Image from "next/image";
import Link from "next/link";
import {
  Camera,
  Edit3,
  ImageMinus,
  MapPin,
  MoreHorizontal,
  Share,
  User,
  X,
} from "lucide-react";
import { ProfileTabs, type ProfileTabKey } from "@/components/customer/profile-tabs";
import { ExpandMenu, anchorOf, menuRowClass, type MenuAnchor } from "@/components/ui/expand-menu";
import type { RawProfileBooking } from "@/components/customer/booking-history";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setPlace, useRestorePlace } from "@/lib/place";
import { takeCountsOld } from "@/lib/my-changes";
import { useRouter } from "next/navigation";
import { useTabHome } from "@/lib/tab-home";
import { FollowStats } from "@/components/customer/follow-stats";
import { ExpandableText } from "@/components/ui/expandable-text";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import type {
  CommunityPost,
  ExtendedProfileSettings,
  Game,
  VenueSummary,
} from "@/types";
import type { BookingInvite } from "@/lib/invites";
import { ShareSheet, type ShareItem } from "@/components/customer/share-sheet";

const loadEditChecker = async () => {
  const { updateProfileSchema } = await import("@/lib/validations");
  const schema = updateProfileSchema.pick({ fullName: true, username: true, location: true, bio: true });
  return (draft: { fullName: string; username: string; location: string; bio: string }) => schema.safeParse(draft);
};
type EditChecker = Awaited<ReturnType<typeof loadEditChecker>>;

interface ProfileScreenProps {
  authenticated: boolean;
  /** Showing the sample demo player (demo mode), not a real account. */
  demo: boolean;
  fullName: string;
  avatarUrl: string | null;
  roles: string[];
  initialSettings: ExtendedProfileSettings;
  bookings: RawProfileBooking[];
  invites: Record<string, BookingInvite>;
  games: Game[];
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
  invites,
  games,
  userPosts,
  savedPosts,
  likedPosts,
  savedVenues,
  followers,
  following,
}: ProfileScreenProps) {
  const router = useRouter();
  const [tab, setTab] = useState<ProfileTabKey>("bookings");
  useRestorePlace((place) => {
    if (place.tab) setTab(place.tab as ProfileTabKey);
  });
  function switchTab(next: ProfileTabKey) {
    setTab(next);
    setPlace({ tab: next }, "replace");
  }
  useTabHome(() => {
    if (tab !== "bookings") switchTab("bookings");
  });
  useEffect(() => {
    if (takeCountsOld()) router.refresh();
  }, [router]);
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
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  const closeMenu = useCallback(() => setMenuAnchor(null), []);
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
  const [picking, setPicking] = useState(false);
  /** The small photo, while it is open big. */
  const [zoomed, setZoomed] = useState<HTMLElement | null>(null);

  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // A short note that fades out by itself.
  useEffect(() => {
    if (!statusMsg) return;
    const t = setTimeout(() => setStatusMsg(null), 3000);
    return () => clearTimeout(t);
  }, [statusMsg]);

  /** Picking a photo opens the adjuster first; the upload happens after "Use photo". */
  function onPickPhoto({ file }: PickedPhoto) {
    setStatusMsg(null);
    setPhotoError(null);
    setCropSrc(URL.createObjectURL(file));
  }

  function closeCropper() {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
  }

  async function uploadCropped(blob: Blob) {
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const up = await uploadWithProgress(new File([blob], blob.type === "image/webp" ? "avatar.webp" : "avatar.jpg", { type: blob.type || "image/jpeg" }), setUploadProgress);
      const upData = up.data;
      if (!up.ok || !upData.url) {
        setPhotoError(upData.error ?? "Couldn't upload that photo. Try another.");
        return;
      }
      const problem = await savePhoto(upData.url);
      if (problem) return setPhotoError(problem);
      setStatusMsg("Profile photo updated");
      closeCropper();
    } catch {
      setPhotoError("Couldn't upload that photo. Check your connection and try again.");
    } finally {
      setPhotoBusy(false);
      setUploadProgress(null);
    }
  }

  /** Saves only the photo, so nothing else in the profile can stop it. Returns what went wrong, if anything. */
  async function savePhoto(url: string | null): Promise<string | null> {
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ avatarUrl: url }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return data.error ?? "Couldn't save your photo. Try again.";
    setPhoto(url);
    setSettings((s) => ({ ...s, avatar_url: url }));
    // Other pages show it too: drop their older copies.
    router.refresh();
    return null;
  }

  async function removePhoto() {
    const problem = await savePhoto(null).catch(() => "Couldn't remove the photo. Check your connection and try again.");
    setStatusMsg(problem ?? "Profile photo removed");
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
    // Other pages show it too: drop their older copies.
    router.refresh();
    return true;
  }

  // Shown under the boxes after pressing Save, and cleared as they are fixed.
  const [editTried, setEditTried] = useState(false);
  // The form checker is fetched when the form opens, so the page itself stays small.
  const [checkEdit, setCheckEdit] = useState<EditChecker | null>(null);
  useEffect(() => {
    if (!editOpen) return;
    loadEditChecker().then((check) => setCheckEdit(() => check), () => {});
  }, [editOpen]);
  const editDraft = { fullName: draftName, username: draftUsername, location: draftLocation, bio: draftBio };
  const checkedEdit = checkEdit?.(editDraft);
  const editErrors: Partial<Record<"fullName" | "username" | "location" | "bio", string[]>> =
    editTried && checkedEdit && !checkedEdit.success ? checkedEdit.error.flatten().fieldErrors : {};

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEditTried(true);
    setSaving(true);
    try {
      // Save pressed before the checker arrived: wait for it. The server checks again either way.
      const check = checkEdit ?? (await loadEditChecker().catch(() => null));
      if (check && !check(editDraft).success) return;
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
    <div className="mx-auto max-w-3xl px-4 pt-1 pb-5 sm:px-6 sm:pb-8 lg:pt-6 space-y-4">
      <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onNote={setStatusMsg} />
      {/* Profile header (centred): photo on top, then name, @username, location,
          bio, sports and counts. Edit / photo / share live in the ••• menu. */}
      <section className="relative rounded-2xl border border-black/10 bg-white px-4 pt-4 pb-4 text-center shadow-2xs sm:px-8">
        {picking && <PhotoPicker title="Profile photo" onClose={() => setPicking(false)} onPick={onPickPhoto} />}
        <div className="absolute top-2 right-2">
          <button
            type="button"
            onClick={(e) => setMenuAnchor(anchorOf(e.currentTarget))}
            aria-label="Profile options"
            aria-haspopup="dialog"
            aria-expanded={menuAnchor !== null}
            className="flex h-11 w-11 items-center justify-center rounded-full text-black hover:bg-zinc-100 cursor-pointer"
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
          <ExpandMenu anchor={menuAnchor} onClose={closeMenu} label="Profile options">
            <button
              type="button"
              className={menuRowClass}
              onClick={() => {
                setEditOpen(true);
                closeMenu();
              }}
            >
              <Edit3 className="h-5 w-5" /> Edit profile
            </button>
            <button
              type="button"
              className={menuRowClass}
              onClick={() => {
                closeMenu();
                setPicking(true);
              }}
            >
              <Camera className="h-5 w-5" /> {photo ? "Change photo" : "Add photo"}
            </button>
            {photo && (
              <button
                type="button"
                className={menuRowClass}
                onClick={() => {
                  closeMenu();
                  void removePhoto();
                }}
              >
                <ImageMinus className="h-5 w-5" /> Remove photo
              </button>
            )}
            {authenticated && (
              <button
                type="button"
                className={menuRowClass}
                onClick={() => {
                  closeMenu();
                  void shareProfile();
                }}
              >
                <Share className="h-5 w-5" /> Share profile
              </button>
            )}
          </ExpandMenu>
        </div>

        {zoomed && photo && <PhotoZoom src={photo} label={`${fullName}'s profile photo`} origin={zoomed} onClose={() => setZoomed(null)} />}
        {/* A photo opens big; without one, the same tap adds it. The camera always changes it. */}
        <div className="relative mx-auto h-20 w-20">
        <button
          type="button"
          onClick={(e) => (photo ? setZoomed(e.currentTarget) : setPicking(true))}
          disabled={photoBusy}
          aria-label={photo ? "View profile photo" : "Add profile photo"}
          className="block h-20 w-20 cursor-pointer rounded-full"
        >
          <span className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-zinc-200">
            {photo ? (
              <Image src={photo} alt="" fill sizes="80px" unoptimized className="object-cover" />
            ) : authenticated ? (
              <span className="text-2xl font-bold text-zinc-700">{fullName.trim().charAt(0).toUpperCase()}</span>
            ) : (
              <User className="h-8 w-8 text-zinc-500" />
            )}
            {photoBusy && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/50">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
              </span>
            )}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setPicking(true)}
          disabled={photoBusy}
          aria-label={photo ? "Change profile photo" : "Choose a profile photo"}
          className="absolute -right-2.5 -bottom-2.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-white text-black">
            <Camera className="h-3.5 w-3.5" />
          </span>
        </button>
        </div>

        <h1 className="mt-2.5 text-lg font-bold leading-tight text-black">{fullName}</h1>
        <p className="text-sm font-medium text-zinc-500">@{settings.username}</p>
        {settings.location && (
          <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-zinc-600">
            <MapPin className="h-3.5 w-3.5 text-zinc-500" />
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
              <li key={sport} className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-black">
                {sport}
              </li>
            ))}
          </ul>
        )}

        <FollowStats username={settings.username} moments={myPosts.length} followers={followers} following={following} />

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
            className="animate-toast-in fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit max-w-[calc(100%-2rem)] rounded-md bg-brand px-4 py-2.5 text-center text-sm font-semibold text-white shadow-lg md:bottom-8"
          >
            {statusMsg}
          </p>
        )}
        {cropSrc && (
          <PhotoCropper src={cropSrc} busy={photoBusy} progress={uploadProgress} error={photoError} onCancel={closeCropper} onDone={uploadCropped} />
        )}
      </section>

      <div id="profile-tabs" className="scroll-mt-20" />
      <ProfileTabs
        tab={tab}
        onTabChange={switchTab}
        authenticated={authenticated}
        bookings={bookings}
        invites={invites}
        games={games}
        userPosts={myPosts}
        authorName={fullName}
        onPostCreated={(post) => {
          setMyPosts((prev) => [post, ...prev]);
          router.refresh();
        }}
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
              <h2 className="text-lg font-bold">
                Edit profile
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

            <form onSubmit={handleEditSubmit} noValidate className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Full Name
                </label>
                <Input
                  aria-label="Full name"
                  aria-invalid={editErrors.fullName ? true : undefined}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                />
                <BoxError text={editErrors.fullName?.[0]} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Username
                </label>
                <Input
                  aria-label="Username"
                  aria-invalid={editErrors.username ? true : undefined}
                  value={draftUsername}
                  onChange={(e) => setDraftUsername(e.target.value)}
                />
                <BoxError text={editErrors.username?.[0]} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Location
                </label>
                <Input
                  aria-label="Location"
                  aria-invalid={editErrors.location ? true : undefined}
                  value={draftLocation}
                  onChange={(e) => setDraftLocation(e.target.value)}
                />
                <BoxError text={editErrors.location?.[0]} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-700">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  className="w-full rounded-xl border border-black/10 p-3 text-sm focus:border-brand focus:outline-none"
                />
                <BoxError text={editErrors.bio?.[0]} />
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

function BoxError({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
      {text}
    </p>
  );
}
