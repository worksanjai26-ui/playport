"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Check, Image as ImageIcon, SwitchCamera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { lockScroll } from "@/lib/lock-scroll";

/** `file` is null for one of PlayPort's own photos, which is already online at `url`. */
export interface PickedPhoto {
  url: string;
  file: File | null;
}

/**
 * PlayPort's own Add photo screen: a camera, your photos in a grid, and a preview before you use one.
 * A website isn't allowed to list the phone's gallery, so "Gallery" asks the phone, which hands over
 * the photos you tap. They are gone again as soon as this screen closes.
 */
export function PhotoPicker({
  title = "Add a photo",
  presets = [],
  onClose,
  onPick,
}: {
  title?: string;
  presets?: { label: string; url: string }[];
  onClose: () => void;
  onPick: (photo: PickedPhoto) => void;
}) {
  useHideBottomNav(true);
  const [photos, setPhotos] = useState<{ url: string; file: File }[]>([]);
  const [chosen, setChosen] = useState<PickedPhoto | null>(null);
  const [camera, setCamera] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** Addresses of the photos in the grid, freed on closing; the one you use is kept. */
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const unlock = lockScroll();
    const made = urls.current;
    return () => {
      unlock();
      made.forEach((url) => URL.revokeObjectURL(url));
      made.clear();
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  function add(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) {
      if (files.length > 0) setError("Those aren't photos. Pick a JPG, PNG or WebP.");
      return;
    }
    setError(null);
    const fresh = images.map((file) => ({ file, url: URL.createObjectURL(file) }));
    fresh.forEach((p) => urls.current.add(p.url));
    setPhotos((old) => [...fresh, ...old]);
    setChosen(fresh[0]);
  }

  const tile = "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand cursor-pointer";
  const picture = (p: PickedPhoto, label: string) => {
    const on = chosen?.url === p.url;
    return (
      <li key={p.url}>
        <button type="button" aria-label={label} aria-pressed={on} onClick={() => setChosen(p)} className={`${tile} bg-zinc-200`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- mostly photos straight from the phone */}
          <img src={p.url} alt="" className="h-full w-full object-cover" />
          {on && (
            <span className="absolute inset-0 rounded-xl border-[3px] border-brand">
              <span className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white">
                <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
              </span>
            </span>
          )}
        </button>
      </li>
    );
  };

  return createPortal(
    <div
      className="m-0! fixed inset-0 z-[80] flex items-center justify-center bg-black/40 sm:p-4"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        if (camera) setCamera(false);
        else onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="animate-fade-up relative flex h-full w-full flex-col overflow-hidden bg-background text-black outline-none sm:h-[min(760px,100%)] sm:max-w-md sm:rounded-3xl"
      >
        <header className="grid shrink-0 grid-cols-[44px_1fr_44px] items-center px-3 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] pb-1.5 sm:pt-3">
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-zinc-200/70 cursor-pointer">
            <X className="h-5 w-5" aria-hidden />
          </button>
          <h2 className="truncate text-center text-[17px] font-bold">{title}</h2>
        </header>

        <div className="mx-4 flex h-[38%] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-zinc-200/70">
          {chosen ? (
            // eslint-disable-next-line @next/next/no-img-element -- a photo straight from the phone
            <img src={chosen.url} alt="The photo you picked" className="h-full w-full object-contain" />
          ) : (
            <p className="px-8 text-center text-sm text-zinc-600">Take a photo, or pick one from your gallery.</p>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-4">
          {error && (
            <p role="alert" className="mb-3 text-sm font-medium text-red-700">
              {error}
            </p>
          )}
          <ul className="grid grid-cols-3 gap-2">
            <li>
              <button type="button" onClick={() => setCamera(true)} className={`${tile} flex-col gap-1.5 bg-white text-sm font-semibold hover:bg-zinc-100`}>
                <Camera className="h-6 w-6 text-brand" aria-hidden /> Camera
              </button>
            </li>
            <li>
              <button type="button" onClick={() => galleryRef.current?.click()} className={`${tile} flex-col gap-1.5 bg-white text-sm font-semibold hover:bg-zinc-100`}>
                <ImageIcon className="h-6 w-6 text-brand" aria-hidden /> Gallery
              </button>
            </li>
            {photos.map((p, i) => picture(p, `Your photo ${i + 1}`))}
          </ul>
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              add([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
          {presets.length > 0 && (
            <>
              <h3 className="mt-5 mb-2 text-sm font-semibold">PlayPort photos</h3>
              <ul className="grid grid-cols-3 gap-2">{presets.map((p) => picture({ url: p.url, file: null }, p.label))}</ul>
            </>
          )}
        </div>

        <div className="shrink-0 border-t border-black/10 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={!chosen}
            onClick={() => {
              if (!chosen) return;
              urls.current.delete(chosen.url);
              onPick(chosen);
              onClose();
            }}
          >
            Use photo
          </Button>
        </div>

        {camera && (
          <CameraView
            onClose={() => setCamera(false)}
            onShot={(file) => {
              setCamera(false);
              add([file]);
            }}
          />
        )}
      </div>
    </div>,
    document.body
  );
}

function CameraView({ onClose, onShot }: { onClose: () => void; onShot: (file: File) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<"environment" | "user">("environment");
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    let stream: MediaStream | null = null;
    async function start() {
      try {
        // Missing on old browsers and on pages without https.
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 } }, audio: false });
        if (!live) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          await videoRef.current.play();
        }
      } catch (e) {
        if (!live) return;
        setProblem(
          (e as Error).name === "NotAllowedError"
            ? "PlayPort can't use the camera. Allow it in your browser's site settings, or pick a photo from your gallery."
            : "The camera didn't open. Pick a photo from your gallery instead."
        );
      }
    }
    void start();
    return () => {
      live = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  function shoot() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob((b) => b && onShot(new File([b], `photo-${Date.now()}.jpg`, { type: "image/jpeg" })), "image/jpeg", 0.92);
  }

  const round = "flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer";
  return (
    <div className="absolute inset-0 flex flex-col bg-[#141418] text-white">
      <div className="px-3 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] pb-1.5 sm:pt-3">
        <button type="button" onClick={onClose} aria-label="Close camera" className={round}>
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>
      <div className="relative min-h-0 flex-1">
        {problem ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <p role="alert" className="text-sm">
              {problem}
            </p>
            <Button type="button" onClick={onClose}>
              Go back to photos
            </Button>
          </div>
        ) : (
          <video
            ref={videoRef}
            muted
            playsInline
            onPlaying={() => setReady(true)}
            className={`h-full w-full object-contain ${facing === "user" ? "-scale-x-100" : ""}`}
          />
        )}
      </div>
      {!problem && (
        <div className="grid grid-cols-3 items-center justify-items-center px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <span aria-hidden />
          <button
            type="button"
            onClick={shoot}
            disabled={!ready}
            aria-label="Take photo"
            className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white disabled:opacity-40 cursor-pointer"
          >
            <span className="h-14 w-14 rounded-full bg-brand" />
          </button>
          <button
            type="button"
            onClick={() => {
              setReady(false);
              setFacing((f) => (f === "user" ? "environment" : "user"));
            }}
            aria-label="Switch camera"
            className={round}
          >
            <SwitchCamera className="h-5 w-5" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
