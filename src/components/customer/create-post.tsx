"use client";

import { useState } from "react";
import Image from "next/image";
import { Select } from "@/components/ui/select";
import { Film, Image as ImageIcon, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CommunityPost, VenueSummary } from "@/types";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";

interface CreatePostProps {
  venues: VenueSummary[];
  authorName: string;
  authorUsername: string;
  onCreated: (post: CommunityPost) => void;
}

const PRESET_MEDIA = [
  { label: "Night Turf Photo", url: "/images/athletes/turf-night.jpg", type: "IMAGE" as const },
  { label: "Football Strike Photo", url: "/images/athletes/football-kick.jpg", type: "IMAGE" as const },
  { label: "Badminton Smash Photo", url: "/images/athletes/badminton-smash.jpg", type: "IMAGE" as const },
  { label: "Football 9:16 Reel", url: "/videos/reels/football-reel.webm", type: "VIDEO" as const },
  { label: "Badminton 9:16 Reel", url: "/videos/reels/badminton-reel.webm", type: "VIDEO" as const },
];

export function CreatePost({
  venues,
  authorName,
  authorUsername,
  onCreated,
}: CreatePostProps) {
  const [open, setOpen] = useState(false);
  useHideBottomNav(open);
  const [postType, setPostType] = useState<"POST" | "REEL">("POST");
  const [mediaUrl, setMediaUrl] = useState("/images/athletes/turf-night.jpg");
  const [mediaType, setMediaType] = useState<"IMAGE" | "VIDEO">("IMAGE");
  const [caption, setCaption] = useState("");
  const [hashtagsRaw, setHashtagsRaw] = useState("PlayPort, ChennaiSports");
  const [sportCategory, setSportCategory] = useState("Football");
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setMediaUrl(objectUrl);
    if (file.type.startsWith("video/")) {
      setMediaType("VIDEO");
      setPostType("REEL");
    } else {
      setMediaType("IMAGE");
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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
          postType,
          mediaUrl,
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
        post_type: postType,
        media_url: mediaUrl,
        media_type: mediaType,
        thumbnail_url:
          mediaType === "VIDEO" ? "/images/athletes/football-kick.jpg" : mediaUrl,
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
        <Plus className="h-4 w-4" />
        Create Post
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center p-0 sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-5 sm:p-6 text-black shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <h2 className="font-display text-2xl font-extrabold uppercase">
                Share Sports Moment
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
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-zinc-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setPostType("POST");
                    setMediaType("IMAGE");
                    setMediaUrl("/images/athletes/turf-night.jpg");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold uppercase cursor-pointer ${
                    postType === "POST"
                      ? "bg-[#09090B] text-white"
                      : "text-zinc-600"
                  }`}
                >
                  <ImageIcon className="h-4 w-4 text-brand" /> Feed Post
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPostType("REEL");
                    setMediaType("VIDEO");
                    setMediaUrl("/videos/reels/football-reel.webm");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold uppercase cursor-pointer ${
                    postType === "REEL"
                      ? "bg-[#09090B] text-white"
                      : "text-zinc-600"
                  }`}
                >
                  <Film className="h-4 w-4 text-brand" /> 9:16 Reel
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Upload Photo/Video or Pick Sample Highlight
                </label>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-zinc-600 file:mr-3 file:rounded-xl file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-brand cursor-pointer"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PRESET_MEDIA.filter((m) =>
                    postType === "REEL" ? m.type === "VIDEO" : m.type === "IMAGE"
                  ).map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setMediaUrl(preset.url);
                        setMediaType(preset.type);
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        mediaUrl === preset.url
                          ? "bg-brand text-white"
                          : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="relative mt-3 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#09090B] ring-1 ring-black/10">
                  {mediaType === "VIDEO" ? (
                    <video
                      src={mediaUrl}
                      muted
                      loop
                      autoPlay
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Image
                      src={mediaUrl}
                      alt="Selected preview"
                      fill
                      unoptimized={mediaUrl.startsWith("blob:")}
                      sizes="480px"
                      className="object-cover"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Caption
                </label>
                <textarea
                  required
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Share match highlights, training PRs, or challenge players..."
                  className="w-full rounded-xl border border-black/10 p-3 text-sm focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p id="cp-sport" className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Sport Category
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
                  <p id="cp-venue" className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
                    Tag PlayPort Arena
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
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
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
                disabled={submitting}
                className="w-full font-bold"
              >
                {submitting ? "Publishing..." : `Publish ${postType === "REEL" ? "Reel" : "Post"}`}
              </Button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
