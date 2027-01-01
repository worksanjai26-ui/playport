"use client";

import type { UploadProgress } from "@/lib/upload";
import { UploadProgressBar } from "@/components/ui/progress-bar";

import { useEffect, useRef, useState } from "react";
import { RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { lockScroll } from "@/lib/lock-scroll";

const OUT = 400; // saved photo is 400 x 400
const MAX_ZOOM = 4;

function fitFrame() {
  if (typeof window === "undefined") return 300;
  return Math.max(200, Math.min(window.innerWidth - 48, window.innerHeight - 260, 380));
}

/**
 * Full-screen photo adjuster for a round profile picture: drag to move,
 * pinch, scroll or use the slider to zoom, rotate in quarter turns.
 * A 3 x 3 grid inside the circle helps line the face up.
 */
export function PhotoCropper({
  src,
  onCancel,
  onDone,
  busy = false,
  progress = null,
  error = null,
}: {
  src: string;
  onCancel: () => void;
  onDone: (blob: Blob) => void;
  busy?: boolean;
  /** Real upload progress, shown above the buttons while saving. */
  progress?: UploadProgress | null;
  /** Why the last try didn't save. The photo stays here, ready to send again. */
  error?: string | null;
}) {
  useHideBottomNav(true);
  const [image, setImage] = useState<HTMLImageElement | HTMLCanvasElement | null>(null);
  const [imgUrl, setImgUrl] = useState(src);
  const [frame, setFrame] = useState(300);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  // Load (and reload after a rotate).
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImage(img);
      setZoom(1);
      setPos({ x: 0, y: 0 });
    };
    img.src = imgUrl;
  }, [imgUrl]);

  // Frame size follows the screen.
  useEffect(() => {
    const fit = () => setFrame(fitFrame());
    const first = requestAnimationFrame(fit);
    window.addEventListener("resize", fit);
    const unlock = lockScroll();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", onKey);
      unlock();
    };
  }, [onCancel]);

  const w = image?.width ?? 1;
  const h = image?.height ?? 1;
  const base = frame / Math.min(w, h); // smallest scale that still fills the circle
  const k = base * zoom;

  // The photo must always cover the whole circle.
  function clamp(p: { x: number; y: number }, z = zoom) {
    const mx = Math.max(0, (w * base * z - frame) / 2);
    const my = Math.max(0, (h * base * z - frame) / 2);
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  }

  function setZoomClamped(z: number) {
    const next = Math.min(MAX_ZOOM, Math.max(1, z));
    setZoom(next);
    setPos((p) => clamp(p, next));
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      setZoomClamped((pinch.current.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.dist);
      return;
    }
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    setPos((p) => clamp({ x: p.x + dx, y: p.y + dy }));
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  function rotate() {
    if (!image) return;
    const c = document.createElement("canvas");
    c.width = image.height;
    c.height = image.width;
    const ctx = c.getContext("2d")!;
    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(image, -image.width / 2, -image.height / 2);
    setImgUrl(c.toDataURL("image/jpeg", 0.92));
  }

  function save() {
    if (!image || busy) return;
    const size = frame / k; // circle size in photo pixels
    const sx = w / 2 + (-frame / 2 - pos.x) / k;
    const sy = h / 2 + (-frame / 2 - pos.y) / k;
    const c = document.createElement("canvas");
    c.width = c.height = OUT;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.drawImage(image, sx, sy, size, size, 0, 0, OUT, OUT);
    // WebP is about a third smaller than JPEG; browsers that can't make it hand back PNG, so use JPEG there.
    c.toBlob((b) => {
      if (b && b.type === "image/webp") onDone(b);
      else c.toBlob((j) => j && onDone(j), "image/jpeg", 0.86);
    }, "image/webp", 0.86);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Adjust profile photo"
      className="animate-fade-up fixed inset-0 z-[70] flex flex-col bg-[#141418] text-white"
    >
      <div className="flex h-14 shrink-0 items-center justify-between px-2">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
        <p className="text-base font-bold">Adjust photo</p>
        <button
          type="button"
          onClick={rotate}
          aria-label="Rotate"
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
        >
          <RotateCw className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex flex-1 touch-none select-none items-center justify-center overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={(e) => setZoomClamped(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
      >
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imgUrl}
            alt=""
            draggable={false}
            className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
            style={{
              width: w * k,
              height: h * k,
              transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
            }}
          />
        )}
        {/* Dim everything outside the circle; grid inside it. */}
        <div
          aria-hidden
          className="pointer-events-none relative rounded-full ring-2 ring-white/90"
          style={{ width: frame, height: frame, boxShadow: "0 0 0 9999px rgba(20,20,24,0.72)" }}
        >
          <div className="absolute inset-0 overflow-hidden rounded-full">
            <span className="absolute inset-y-0 left-1/3 w-px bg-white/60" />
            <span className="absolute inset-y-0 left-2/3 w-px bg-white/60" />
            <span className="absolute inset-x-0 top-1/3 h-px bg-white/60" />
            <span className="absolute inset-x-0 top-2/3 h-px bg-white/60" />
          </div>
        </div>
      </div>

      <div className="shrink-0 space-y-4 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <p className="text-center text-xs text-white/70">Drag to move. Pinch or use the slider to zoom.</p>
        <div className="mx-auto flex max-w-sm items-center gap-3">
          <ZoomOut className="h-4 w-4 shrink-0 text-white/70" />
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoomClamped(Number(e.target.value))}
            aria-label="Zoom"
            className="h-2 flex-1 cursor-pointer accent-brand"
          />
          <ZoomIn className="h-4 w-4 shrink-0 text-white/70" />
        </div>
        {error && (
          <p role="alert" className="mx-auto max-w-sm rounded-xl bg-white px-3 py-2 text-center text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {progress && <UploadProgressBar progress={progress} className="mx-auto max-w-sm" />}
        <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="tactile h-12 rounded-full border border-white/25 text-sm font-bold text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!image || busy}
            className="tactile h-12 rounded-full bg-brand text-sm font-bold text-white disabled:opacity-60 cursor-pointer"
          >
            {busy ? (progress?.stage === "sending" ? `Uploading ${progress.percent}%` : "Saving…") : error ? "Try again" : "Use photo"}
          </button>
        </div>
      </div>
    </div>
  );
}
