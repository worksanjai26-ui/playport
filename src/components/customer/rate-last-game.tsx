"use client";

import { uploadWithProgress, type UploadProgress } from "@/lib/upload";
import { UploadProgressBar } from "@/components/ui/progress-bar";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera, EyeOff, Star, Trash2, UserRound } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { formatDateIST, formatTimeIST } from "@/lib/utils";

export type RateableBooking = {
  id: string;
  venueId: string;
  venueName: string;
  resource: string | null;
  startAt: string;
};

const KEY = "pp-rate-asked";
const WORDS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];
const NOTE_MAX = 300;

/** "Rahul Mehta" -> "Rahul M": first name and last initial, never the full name. */
export function publicName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PlayPort player";
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}`;
}

function alreadyAsked(id: string) {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).includes(id);
  } catch {
    return false;
  }
}

function markAsked(id: string) {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[];
    localStorage.setItem(KEY, JSON.stringify([...new Set([...list, id])].slice(-50)));
  } catch {
    // Storage blocked: the sheet may ask again next visit, which is harmless.
  }
}

/**
 * Asks once how the player's most recent completed game went.
 * One tap on a star is a full rating; writing, a photo and the name choice
 * appear after that and are all optional.
 */
export function RateLastGame({ booking, authorName }: { booking: RateableBooking; authorName: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [anonymous, setAnonymous] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const name = publicName(authorName);

  useEffect(() => {
    if (alreadyAsked(booking.id)) return;
    const t = window.setTimeout(() => setOpen(true), 1500);
    return () => window.clearTimeout(t);
  }, [booking.id]);

  function close() {
    markAsked(booking.id);
    setOpen(false);
  }

  async function addPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That file isn't a photo. Pick a JPG, PNG or WebP.");
      return;
    }
    setError(null);
    setUploading(true);
    try {
      const res = await uploadWithProgress(file, setUploadProgress);
      const data = res.data;
      if (!res.ok || !data.url) throw new Error(data.error ?? "The photo didn't upload.");
      setPhoto(data.url);
    } catch (e) {
      setError(`${(e as Error).message} Try another photo, or send your rating without one.`);
    } finally {
      setUploading(false);
      setUploadProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function submit() {
    setStatus("saving");
    setError(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          venueId: booking.venueId,
          rating,
          comment: comment.trim() || undefined,
          photoUrl: photo ?? undefined,
          anonymous,
        }),
      });
      if (!res.ok) throw new Error();
      markAsked(booking.id);
      setStatus("done");
      window.setTimeout(() => setOpen(false), 1600);
    } catch {
      setStatus("error");
      setError("Your rating didn't send. Check your connection and tap Send rating again.");
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title="Rate your last game"
      footer={
        status === "done" || rating === 0 ? null : (
          <Button
            type="button"
            variant="accent"
            size="lg"
            onClick={submit}
            disabled={uploading}
            loading={status === "saving"}
            className="w-full rounded-full"
          >
            {status === "saving" ? "Sending rating…" : comment.trim() || photo ? "Post review" : "Send rating"}
          </Button>
        )
      }
    >
      {status === "done" ? (
        <div className="py-8 text-center" role="status">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white">
            <Star className="h-7 w-7 fill-white" />
          </span>
          <p className="mt-3 text-base font-bold text-black">Thanks for rating!</p>
          <p className="mt-1 text-sm text-zinc-500">It helps other players pick the right arena.</p>
        </div>
      ) : (
        <div>
          <div className="text-center">
            <p className="text-lg font-bold leading-snug text-black">{booking.venueName}</p>
            <p className="mt-1 text-sm font-medium text-zinc-600">
              {formatDateIST(booking.startAt)}, {formatTimeIST(booking.startAt)}
              {booking.resource ? ` · ${booking.resource}` : ""}
            </p>
            <p className="mt-5 text-sm font-semibold text-black">How was your game? Tap a star.</p>

            <div className="mt-3 flex justify-center gap-1" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}: ${WORDS[n]}`}
                  onClick={() => setRating(n)}
                  className="flex w-14 flex-col items-center gap-1 p-1 active:scale-90 transition-transform cursor-pointer"
                >
                  <Star
                    className={`h-10 w-10 transition-colors ${n <= rating ? "fill-brand text-brand" : "text-zinc-300"}`}
                    strokeWidth={1.5}
                  />
                  <span className={`text-[11px] font-semibold ${n === rating ? "text-brand" : "text-zinc-500"}`}>{WORDS[n]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Everything below is optional and only shows once a star is picked. */}
          {rating > 0 && (
            <div className="animate-sheet-up mt-5 space-y-4">
              <div>
                <label htmlFor="rate-note" className="block text-sm font-semibold text-black">
                  Write a review <span className="font-normal text-zinc-500">(optional)</span>
                </label>
                <textarea
                  id="rate-note"
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, NOTE_MAX))}
                  maxLength={NOTE_MAX}
                  rows={3}
                  aria-describedby="rate-note-count"
                  placeholder="What should other players know?"
                  className="mt-1.5 w-full resize-none rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm text-black outline-none focus:border-brand"
                />
                <p
                  id="rate-note-count"
                  aria-live="polite"
                  className={`text-right text-xs tabular-nums ${NOTE_MAX - comment.length <= 20 ? "font-bold text-brand" : "text-zinc-500"}`}
                >
                  {comment.length}/{NOTE_MAX}
                </p>
              </div>

              {/* Photo: one tap to add; a clear Remove button sits above the picture. */}
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) => addPhoto(e.target.files?.[0])}
                />
                {photo ? (
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-semibold text-black">Your photo</p>
                      <button
                        type="button"
                        onClick={() => setPhoto(null)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 active:scale-95 transition-transform cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" /> Remove photo
                      </button>
                    </div>
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-zinc-100">
                      <Image src={photo} alt="Your review photo" fill sizes="480px" className="object-cover" unoptimized={photo.startsWith("/api/")} />
                    </div>
                  </div>
                ) : uploadProgress ? (
                  <UploadProgressBar progress={uploadProgress} />
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="flex h-14 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-dashed border-black/20 bg-white text-sm font-semibold text-black active:scale-[0.99] transition-transform disabled:opacity-60 cursor-pointer"
                  >
                    <Camera className={`h-5 w-5 text-brand ${uploading ? "animate-pulse" : ""}`} />
                    {uploading ? "Uploading photo… a few seconds" : "Add a photo (optional)"}
                  </button>
                )}
              </div>

              {/* Exactly what other players will see. */}
              <div>
                <p className="text-sm font-semibold text-black">Post as</p>
                <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Post as">
                  {[
                    { anon: false, label: name, icon: UserRound },
                    { anon: true, label: "Anonymous", icon: EyeOff },
                  ].map((o) => (
                    <button
                      key={o.label}
                      type="button"
                      role="radio"
                      aria-checked={anonymous === o.anon}
                      onClick={() => setAnonymous(o.anon)}
                      className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                        anonymous === o.anon ? "border-brand bg-brand-tint text-black" : "border-black/10 bg-white text-zinc-700"
                      }`}
                    >
                      <o.icon className="h-4 w-4" /> {o.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 rounded-xl border border-black/10 bg-zinc-50 p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">Public preview</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                      {anonymous ? <EyeOff className="h-4 w-4" /> : name[0]}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-black">{anonymous ? "Anonymous player" : name}</p>
                      <p className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={`h-3.5 w-3.5 ${n <= rating ? "fill-brand text-brand" : "text-zinc-300"}`} />
                        ))}
                      </p>
                    </div>
                  </div>
                  {comment.trim() && <p className="mt-2 whitespace-pre-line text-sm text-zinc-700">{comment.trim()}</p>}
                  {photo && <p className="mt-1 text-xs text-zinc-500">+ 1 photo</p>}
                  <p className="mt-2 text-xs text-zinc-500">
                    {anonymous
                      ? "Your name and profile picture stay hidden. It still shows as a review from a real booking."
                      : `Everyone sees “${name}”, never your full name or contact details.`}
                  </p>
                </div>
              </div>
            </div>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {error}
            </p>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
