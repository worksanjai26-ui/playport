"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Play, Pause, Info, Gauge } from "lucide-react";
import {
  ANIMATION_SPECS,
  type AnimationState,
  type LoadedClipStatus,
} from "@/lib/three/human-animation-controller";

const HeroHumanBackground = dynamic(
  () =>
    import("@/components/common/hero-human-background").then(
      (mod) => mod.HeroHumanBackground
    ),
  { ssr: false }
);

export function Hero3DExperience({ children }: { children: React.ReactNode }) {
  const [activeState, setActiveState] = useState<AnimationState>("kicking");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [statuses, setStatuses] = useState<LoadedClipStatus[]>([]);
  const [showAssetInfo, setShowAssetInfo] = useState(false);

  const activeStatus = statuses.find((s) => s.state === activeState);

  return (
    <section className="relative min-h-[88vh] overflow-hidden bg-[#09090B] text-white border-b border-white/10 flex flex-col justify-between">
      {/* Subtle Stadium Grid Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />
      <div className="pointer-events-none absolute -left-24 top-0 h-96 w-96 rounded-full bg-brand/15 blur-3xl" />

      {/* Full-Viewport Transparent Real-Time 3D Human Athlete + Cannon-es Football */}
      <HeroHumanBackground
        activeState={activeState}
        paused={paused}
        speed={speed}
        onStatusUpdate={setStatuses}
      />

      {/* Left-side cinematic readability gradient so text & buttons stay 100% crisp */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090B]/92 via-[#09090B]/48 to-transparent lg:via-[#09090B]/35"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#09090B] to-transparent"
        aria-hidden="true"
      />

      {/* Foreground Website Content */}
      <div className="relative z-10 flex-1 flex flex-col justify-between">
        {children}

        {/* Interactive Mixamo Motion-Capture Controller HUD */}
        <div className="mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6">
          <div className="inline-flex max-w-full flex-col gap-2 rounded-2xl border border-white/10 bg-black/80 p-2.5 backdrop-blur-md shadow-2xl">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-brand">
                MOCAP STUDIO
              </span>

              {ANIMATION_SPECS.map((spec) => {
                const selected = spec.state === activeState;
                return (
                  <button
                    key={spec.state}
                    type="button"
                    onClick={() => setActiveState(spec.state)}
                    className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wide transition-all cursor-pointer ${
                      selected
                        ? "bg-brand text-white shadow-[0_1px_2px_rgba(255,85,0,0.35),0_4px_8px_-2px_rgba(255,85,0,0.35),0_10px_20px_-6px_rgba(255,85,0,0.5)]"
                        : "bg-zinc-900/90 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                    }`}
                  >
                    {spec.label}
                  </button>
                );
              })}

              <div className="mx-1 h-5 w-px bg-zinc-800 hidden sm:block" />

              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Resume 3D animation" : "Pause 3D animation"}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-bold text-zinc-200 hover:border-brand cursor-pointer"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5 text-brand" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
                {paused ? "Play" : "Pause"}
              </button>

              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 1.4 : s === 1.4 ? 0.6 : 1))}
                title="Cycle animation playback speed"
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-900 px-2.5 py-1.5 font-mono-tech text-[11px] font-bold text-zinc-200 hover:border-brand cursor-pointer"
              >
                <Gauge className="h-3.5 w-3.5 text-brand" />
                {speed}x
              </button>

              <button
                type="button"
                onClick={() => setShowAssetInfo((v) => !v)}
                aria-label="Show 3D animation asset source details"
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer"
              >
                <Info className="h-3.5 w-3.5 text-brand" />
                Mocap Info
              </button>
            </div>

            {showAssetInfo && activeStatus && (
              <div className="rounded-xl border border-white/10 bg-zinc-950/95 px-3 py-2 text-[11px] text-zinc-300">
                <span className="font-mono-tech font-bold uppercase text-brand">
                  [{activeStatus.loaded ? "ACTIVE MOCAP" : "LOADING"}]
                </span>{" "}
                {activeStatus.description} • {activeStatus.duration.toFixed(2)}s
                {activeStatus.linearSpeedMps > 0.1
                  ? ` • ${activeStatus.linearSpeedMps.toFixed(2)} m/s stride`
                  : ""}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
