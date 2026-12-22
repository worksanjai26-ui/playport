import { mb, type UploadProgress } from "@/lib/upload";

/** A bar that fills with real progress, the step in words, and the number. */
export function ProgressBar({ label, detail, percent, className = "" }: { label: string; detail?: string; percent: number | null; className?: string }) {
  return (
    <div className={`rounded-xl border border-brand/30 bg-brand-tint p-3 ${className}`} role="status" aria-live="polite">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-bold text-black">{label}</span>
        {percent !== null && <span className="font-bold tabular-nums text-brand">{percent}%</span>}
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-white"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent ?? undefined}
      >
        {percent === null ? (
          <span className="block h-full w-1/3 animate-[progressSlide_1s_ease-in-out_infinite] rounded-full bg-brand" />
        ) : (
          <span className="block h-full rounded-full bg-brand transition-[width] duration-300 ease-out" style={{ width: `${Math.max(4, percent)}%` }} />
        )}
      </div>
      {detail && <p className="mt-1 text-[11px] text-zinc-700 tabular-nums">{detail}</p>}
    </div>
  );
}

/** Upload progress in plain words: "Uploading photo 64%, 1.2 MB of 1.9 MB", then "Saving it…". */
export function UploadProgressBar({ progress, what = "photo", className }: { progress: UploadProgress; what?: string; className?: string }) {
  return progress.stage === "sending" ? (
    <ProgressBar
      className={className}
      label={`Step 1 of 2 · Uploading your ${what}`}
      percent={progress.percent}
      detail={progress.total ? `${mb(progress.sent)} of ${mb(progress.total)} sent` : undefined}
    />
  ) : (
    <ProgressBar className={className} label={`Step 2 of 2 · Saving your ${what}`} percent={null} detail="Almost done, a second or two" />
  );
}
