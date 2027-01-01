"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, Check, Image as ImageIcon, SwitchCamera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { lockScroll } from "@/lib/lock-scroll";

export interface PickedPhoto {
  url: string;
  file: File;
}

/**
 * PlayPort's own Add photo screen: a camera, your photos in a grid, and a preview before you use one.
 * A website isn't allowed to list the phone's gallery, so "Gallery" asks the phone, which hands over
 * the photos you tap. They are gone again as soon as this screen closes.
 */
export function PhotoPicker({
  title = "Add a photo",
  onClose,
  onPick,
}: {
  title?: string;
  onClose: () => void;
  onPick: (photo: PickedPhoto) => void;
}) {
  useHideBottomNav(true);
  const [photos, setPhotos] = useState<{ url: string; file: File }[]>([]);
  const [chosen, setChosen] = useState<PickedPhoto | null>(null);
  const [camera, setCamera] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dropping, setDropping] = useState(false);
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

  function closeCamera() {
    setCamera(false);
    // So the keyboard (Esc, Tab) carries on from this screen.
    panelRef.current?.focus({ preventScroll: true });
  }

  /** Photos dropped or pasted from a laptop's file manager. */
  function take(files: File[]) {
    if (files.length === 0) return;
    if (camera) closeCamera();
    add(files);
  }
  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const files = [...(e.clipboardData?.files ?? [])];
    if (files.length === 0) return;
    e.preventDefault();
    take(files);
  });
  useEffect(() => {
    const listen = (e: ClipboardEvent) => onPaste(e);
    window.addEventListener("paste", listen);
    return () => window.removeEventListener("paste", listen);
  }, []);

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
        if (camera) closeCamera();
        else onClose();
      }}
      // A photo already on this screen isn't a new one.
      onDragStart={(e) => e.preventDefault()}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        // Without this the browser opens the photo and leaves PlayPort.
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setDropping(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDropping(false);
        take([...e.dataTransfer.files]);
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={`animate-fade-up relative flex h-full w-full flex-col overflow-hidden bg-background text-black outline-none sm:h-[min(620px,100%)] sm:max-w-md sm:rounded-3xl ${
          // Laptops: the camera gets a wide window in the shape of its picture, as big as the screen allows.
          camera ? "md:landscape:aspect-video md:landscape:h-auto md:landscape:w-[min(1280px,100%,calc((100dvh-2rem)*16/9))] md:landscape:max-w-none" : ""
        }`}
      >
        <header className="grid shrink-0 grid-cols-[44px_1fr_44px] items-center px-3 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] pb-1.5 sm:pt-3">
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-zinc-200/70 cursor-pointer">
            <X className="h-5 w-5" aria-hidden />
          </button>
          <h2 className="truncate text-center text-[17px] font-bold">{title}</h2>
        </header>

        <div className="relative mx-4 flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-zinc-200/70">
          {dropping && (
            // Laid on top: swapping what is under the pointer would hide the moment the photo is dragged away.
            <p className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl border-2 border-dashed border-brand bg-brand-tint px-8 text-center text-sm font-semibold">
              Drop the photo to add it
            </p>
          )}
          {chosen ? (
            // eslint-disable-next-line @next/next/no-img-element -- a photo straight from the phone
            <img src={chosen.url} alt="The photo you picked" className="h-full w-full object-contain" />
          ) : (
            <p className="px-8 text-center text-sm text-zinc-600">
              Take a photo, or pick one from your gallery.
              <span className="mt-1 hidden [@media(hover:hover)_and_(pointer:fine)]:block">You can also drag a photo here or paste it.</span>
            </p>
          )}
        </div>

        <div className="max-h-[45%] shrink-0 overflow-y-auto overscroll-contain px-4 pt-4 pb-4">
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
            onClose={closeCamera}
            onShot={(file) => {
              closeCamera();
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
  const viewRef = useRef<HTMLDivElement>(null);
  const taken = useRef(false);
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
    if (!ready || taken.current || !video?.videoWidth) return;
    taken.current = true;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    canvas.toBlob(
      (b) => {
        if (b) onShot(new File([b], `photo-${Date.now()}.jpg`, { type: "image/jpeg" }));
        else taken.current = false;
      },
      "image/jpeg",
      0.92
    );
  }

  // Enter takes the photo, unless another button here was reached with Tab.
  const onEnter = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== "Enter" || problem) return;
    if (document.activeElement instanceof HTMLButtonElement && viewRef.current?.contains(document.activeElement)) {
      if (!document.activeElement.hasAttribute("data-shutter")) return;
    }
    e.preventDefault();
    // Still held down from opening the camera.
    if (!e.repeat) shoot();
  });
  useEffect(() => {
    viewRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => onEnter(e);
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const round = "flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 md:landscape:bg-black/45 md:landscape:hover:bg-black/60 cursor-pointer";
  return (
    <div ref={viewRef} tabIndex={-1} className="absolute inset-0 flex flex-col bg-[#141418] text-white outline-none">
      <div className="px-3 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] pb-1.5 sm:pt-3 md:landscape:absolute md:landscape:top-1 md:landscape:left-1 md:landscape:z-1">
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
        <div className="grid grid-cols-3 items-center justify-items-center px-6 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:landscape:absolute md:landscape:inset-x-0 md:landscape:bottom-0">
          <span className="invisible justify-self-start rounded-full bg-black/45 px-3.5 py-2 text-[13px] font-medium md:landscape:[@media(hover:hover)]:visible">
            Press Enter to take the photo
          </span>
          <button
            type="button"
            data-shutter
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
              viewRef.current?.focus({ preventScroll: true }); // so Enter takes the photo, not another switch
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
