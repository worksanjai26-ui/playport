"use client";

import { uploadWithProgress, type UploadProgress } from "@/lib/upload";
import { UploadProgressBar } from "@/components/ui/progress-bar";

import { useState } from "react";
import Image from "next/image";
import { ImagePlus, Plus, X } from "lucide-react";
import { PhotoPicker } from "@/components/ui/lazy-photo";
import type { PickedPhoto } from "@/components/ui/photo-picker";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import type { CommunityPost, VenueSummary } from "@/types";

interface CreatePostProps {
  venues: VenueSummary[];
  authorName: string;
  authorUsername: string;
  onCreated: (post: CommunityPost) => void;
  /** Text on the full button (default "New Post"). */
  label?: string;
}

const PRESET_PHOTOS = [
  { label: "Night Turf", url: "/images/athletes/turf-night.jpg" },
  { label: "Football", url: "/images/athletes/football-kick.jpg" },
  { label: "Badminton", url: "/images/athletes/badminton-smash.jpg" },
  { label: "Tennis", url: "/images/athletes/tennis-action.jpg" },
  { label: "Strength Gym", url: "/images/athletes/gym-strength.jpg" },
];

export function CreatePost({
  venues,
  authorName,
  authorUsername,
  onCreated,
  label = "New Post",
}: CreatePostProps) {
  const [open, setOpen] = useState(false);
  useHideBottomNav(open);
  // Every moment has a photo.
  const mediaType = "IMAGE" as const;
  const [mediaUrl, setMediaUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtagsRaw, setHashtagsRaw] = useState("");
  const [sportCategory, setSportCategory] = useState("Football");
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [picking, setPicking] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function pickPhoto({ file, url }: PickedPhoto) {
    if (!file) {
      setError(null);
      setMediaUrl(url);
      return;
    }
    setError(null);
    setUploadingMedia(true);
    try {
      const res = await uploadWithProgress(file, setUploadProgress);
      const data = res.data;
      if (!res.ok || !data.url) {
        setError(data.error ?? "Photo upload failed.");
        return;
      }
      setMediaUrl(data.url);
    } catch {
      setError("The photo didn't upload because the connection dropped. Check your internet and pick it again.");
      } finally {
      setUploadingMedia(false);
      setUploadProgress(null);
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!mediaUrl) {
      setError("Add a photo");
      return;
    }
    if (caption.trim().length < 3) {
      setError("Write a caption");
      return;
    }
    const hashtags = hashtagsRaw
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#/, "").trim())
      .filter(Boolean);

    const taggedVenue = venues.find((v) => v.id === selectedVenueId) ?? null;

    setSubmitting(true);
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_POST",
          postType: "POST",
          mediaUrl: mediaType === "IMAGE" ? mediaUrl : "",
          mediaType,
          caption,
          hashtags,
          sportCategory,
          venueId: taggedVenue?.id ?? null,
          locationName: taggedVenue ? `${taggedVenue.locality}, ${taggedVenue.city}` : "Chennai",
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error ?? "Unable to publish post");
        return;
      }

      const newPost: CommunityPost = {
        id: payload.post?.id ?? `local-post-${Date.now()}`,
        author_id: "self",
        author_name: authorName,
        author_username: authorUsername,
        author_avatar: "/images/athletes/football-kick.jpg",
        author_verified: true,
        post_type: "POST",
        media_url: mediaType === "IMAGE" ? mediaUrl : "",
        media_type: mediaType,
        thumbnail_url: mediaType === "IMAGE" ? mediaUrl : null,
        caption: caption.trim(),
        hashtags,
        sport_category: sportCategory,
        venue_id: taggedVenue?.id ?? null,
        venue_slug: taggedVenue?.slug ?? null,
        venue_name: taggedVenue?.name ?? null,
        location_name: taggedVenue
          ? `${taggedVenue.locality}, ${taggedVenue.city}`
          : "Chennai",
        likes_count: 0,
        comments_count: 0,
        shares_count: 0,
        liked_by_me: false,
        saved_by_me: false,
        comments: [],
        created_at: new Date().toISOString(),
      };

      onCreated(newPost);
      setCaption("");
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="accent"
        size="sm"
        onClick={() => setOpen(true)}
        className="font-bold whitespace-nowrap"
      >
        <Plus className="h-4 w-4" strokeWidth={2} />
        {label}
      </Button>

      {open && (
        <div className="sheet-backdrop m-0! fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center p-0 sm:p-4">
          <div className="sheet-panel relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white text-black shadow-2xl">
          {/* The form scrolls inside the sheet, so the sheet itself never scrolls. */}
          <div className="max-h-[90dvh] overflow-y-auto overscroll-contain rounded-t-3xl p-5 sm:rounded-3xl sm:p-6">
            <div className="flex items-center justify-between border-b border-black/10 pb-3.5">
              <h2 className="text-lg font-bold tracking-tight text-black">
                New moment
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close post composer"
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublish} className="mt-4 space-y-4">
              {mediaType === "IMAGE" && (
                <div>
                  {mediaUrl ? (
                    <>
                      <div className="relative mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-2xl bg-zinc-100">
                        <Image
                          src={mediaUrl}
                          alt="Your photo"
                          fill
                          unoptimized={mediaUrl.startsWith("data:") || mediaUrl.startsWith("/api/")}
                          sizes="480px"
                          className="object-cover"
                        />
                      </div>
                      <Button type="button" variant="outline" className="mt-2 w-full" disabled={uploadingMedia} onClick={() => setPicking(true)}>
                        Change photo
                      </Button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPicking(true)}
                      disabled={uploadingMedia}
                      className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-2xl bg-zinc-100 text-sm font-semibold text-black hover:bg-zinc-200 disabled:opacity-60 cursor-pointer"
                    >
                      <ImagePlus className="h-7 w-7 text-brand" aria-hidden />
                      Add a photo
                    </button>
                  )}
                  {uploadProgress && <UploadProgressBar progress={uploadProgress} className="mt-2" />}
                  {picking && <PhotoPicker presets={PRESET_PHOTOS} onClose={() => setPicking(false)} onPick={pickPhoto} />}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Post content
                </label>
                <textarea
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Share match results, partner requests, training notes, or arena reviews..."
                  className="block w-full rounded-xl border border-black/10 p-3 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
                <div>
                  <p id="cp-sport" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                    Sport category
                  </p>
                  <Select
                    labelledBy="cp-sport"
                    value={sportCategory}
                    onChange={setSportCategory}
                    options={[
                      "Football",
                      "Cricket",
                      "Badminton",
                      "Tennis",
                      "Swimming",
                      "Basketball",
                      "Gaming",
                      "Gym & Fitness",
                      "Bowling",
                    ].map((s) => ({ value: s, label: s }))}
                  />
                </div>

                <div>
                  <p id="cp-venue" className="mb-1.5 block text-xs font-semibold text-zinc-700">
                    Tag PlayPort arena
                  </p>
                  <Select
                    labelledBy="cp-venue"
                    value={selectedVenueId}
                    onChange={setSelectedVenueId}
                    options={[
                      { value: "", label: "None" },
                      ...venues.map((v) => ({ value: v.id, label: v.name, hint: v.locality })),
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-zinc-700">
                  Hashtags (comma separated)
                </label>
                <Input
                  value={hashtagsRaw}
                  onChange={(e) => setHashtagsRaw(e.target.value)}
                  placeholder="ChennaiFootball, NightTurf, PlayPort"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                variant="accent"
                size="lg"
                loading={submitting || uploadingMedia}
                className="w-full font-bold"
              >
                {uploadingMedia ? (uploadProgress?.stage === "sending" ? `Uploading photo ${uploadProgress.percent}%` : "Saving photo…") : submitting ? "Sharing moment…" : "Share moment"}
              </Button>
            </form>
          </div>
          </div>
        </div>
      )}
    </>
  );
}
