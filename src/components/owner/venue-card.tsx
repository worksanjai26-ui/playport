"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, MapPin, Pencil, Star, Trash2 } from "lucide-react";
import type { OwnerVenueDetails } from "@/services/owner.service";
import { ApprovalSteps, approvalLabel } from "@/components/owner/approval-steps";
import { VenueCreateForm } from "@/components/owner/venue-create-form";
import { ProgressBar } from "@/components/ui/progress-bar";
import { uploadWithProgress, type UploadProgress } from "@/lib/upload";
import { addPhoto, makeCover, removePhoto } from "@/app/owner/actions";
import { ResultNote, useAction } from "@/components/owner/owner-ui";

const MAX_PHOTOS = 10;

function Photos({ details }: { details: OwnerVenueDetails }) {
  const { venue, photos } = details;
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { pending, result, run } = useAction();

  async function upload(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, MAX_PHOTOS - photos.length);
    setUploadError(null);
    for (const file of list) {
      try {
        const res = await uploadWithProgress(file, setProgress);
        if (!res.ok || !res.data.url) {
          setUploadError(res.data.error ?? "That photo didn't upload. Try again.");
          break;
        }
        const saved = await addPhoto(venue.id, res.data.url);
        if (!saved.ok) {
          setUploadError(saved.error);
          break;
        }
      } catch {
        setUploadError("You seem to be offline. Check your connection and try again.");
        break;
      }
    }
    setProgress(null);
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-black">
          Photos <span className="font-semibold text-zinc-500">· {photos.length} of {MAX_PHOTOS}</span>
        </p>
      </div>
      {photos.length === 0 && (
        <p className="mt-0.5 text-xs text-zinc-600">Clear photos help players pick your venue. Add at least three.</p>
      )}
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-zinc-100">
            <Image src={p.public_url} alt="" fill sizes="120px" className="object-cover" unoptimized={p.public_url.startsWith("data:")} />
            {p.is_primary && (
              <span className="absolute left-1 top-1 rounded-md bg-brand px-1.5 py-0.5 text-[11px] font-bold text-white">Cover</span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-gradient-to-t from-black/50 to-transparent p-1">
              {!p.is_primary && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(() => makeCover(venue.id, p.id))}
                  aria-label="Make this the cover photo"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-brand cursor-pointer"
                >
                  <Star className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => removePhoto(venue.id, p.id))}
                aria-label="Remove this photo"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li>
            <button
              type="button"
              disabled={progress !== null}
              onClick={() => input.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand/50 text-xs font-semibold text-brand hover:bg-brand-tint cursor-pointer disabled:opacity-60"
            >
              <ImagePlus className="h-6 w-6" />
              <span>Add<span className="max-[359px]:sr-only"> photos</span></span>
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        aria-label="Choose venue photos"
        onChange={(e) => upload(e.target.files)}
      />
      {progress && (
        <div className="mt-2">
          <ProgressBar
            percent={progress.stage === "sending" ? progress.percent : null}
            label={progress.stage === "sending" ? "Uploading photo" : "Saving photo"}
          />
        </div>
      )}
      {uploadError && <div className="mt-2"><ResultNote result={{ ok: false, error: uploadError }} /></div>}
      {result && !result.ok && <div className="mt-2"><ResultNote result={result} /></div>}
    </div>
  );
}

export function OwnerVenueCard({ details }: { details: OwnerVenueDetails }) {
  const { venue } = details;
  const [fixing, setFixing] = useState(false);
  const tag = approvalLabel(venue.approval_status);
  const canFix = venue.approval_status === "REJECTED" || venue.approval_status === "DRAFT";

  return (
    <li className="space-y-4 rounded-2xl border border-black/10 bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-base font-bold text-black">{venue.name}</p>
          <p className="mt-0.5 flex items-start gap-1 text-xs text-zinc-600">
            <MapPin className="mt-px h-3.5 w-3.5 shrink-0 text-zinc-500" /> {venue.locality}
          </p>
        </div>
        <span className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-bold ${tag.tone}`}>{tag.text}</span>
      </div>

      {venue.approval_status !== "APPROVED" && !fixing && (
        <ApprovalSteps status={venue.approval_status} reason={venue.rejection_reason} />
      )}

      {canFix &&
        (fixing ? (
          <div>
            <p className="mb-3 text-sm font-bold text-black">Fix the details and send again</p>
            {venue.rejection_reason && (
              <p className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{venue.rejection_reason}</p>
            )}
            <VenueCreateForm editing={venue} onDone={() => setFixing(false)} />
            <button type="button" onClick={() => setFixing(false)} className="h-11 w-full text-sm font-semibold text-zinc-600 cursor-pointer">
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setFixing(true)}
            className="flex h-12 w-full sm:w-auto sm:px-8 items-center justify-center gap-2 rounded-full bg-brand text-base font-semibold text-white hover:bg-brand-hover cursor-pointer"
          >
            <Pencil className="h-5 w-5" /> {venue.approval_status === "DRAFT" ? "Finish and send" : "Fix and send again"}
          </button>
        ))}

      <Photos details={details} />
    </li>
  );
}
