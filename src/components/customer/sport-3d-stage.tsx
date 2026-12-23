"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Zap, Activity, Box } from "lucide-react";
import { ThreeSportCanvas, type SportScene } from "@/components/customer/three-sport-canvas";

const SCENES: Array<{
  id: SportScene;
  code: string;
  label: string;
  venue: string;
  locality: string;
  price: string;
  href: string;
  statLabel: string;
  statValue: string;
}> = [
  {
    id: "football",
    code: "01",
    label: "Turf Strike",
    venue: "Marina Kickoff Turf",
    locality: "Velachery • 7v7 FIFA Pitch",
    price: "₹1,200 / hr",
    href: "/venues/marina-kickoff-turf-velachery",
    statLabel: "FREE KICK CURVE",
    statValue: "108 KM/H",
  },
  {
    id: "swimming",
    code: "02",
    label: "Pool Dive",
    venue: "Adyar BlueWave Aquatics",
    locality: "Adyar • 25m Ozone Pool",
    price: "₹350 / session",
    href: "/venues/adyar-bluewave-aquatics",
    statLabel: "3D WAVE PHYSICS",
    statValue: "27.5°C",
  },
  {
    id: "badminton",
    code: "03",
    label: "Court Smash",
    venue: "Anna Nagar Shuttle Pavilion",
    locality: "Anna Nagar • BWF Wooden",
    price: "₹450 / hr",
    href: "/venues/anna-nagar-shuttle-pavilion",
    statLabel: "SMASH VELOCITY",
    statValue: "312 KM/H",
  },
];

export function Sport3DStage() {
  const [active, setActive] = useState<SportScene>("football");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActive((prev) =>
        prev === "football" ? "swimming" : prev === "swimming" ? "badminton" : "football"
      );
    }, 6500);
    return () => clearInterval(timer);
  }, [paused]);

  const current = SCENES.find((s) => s.id === active) ?? SCENES[0];

  return (
    <div
      className="select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#111115] via-[#09090B] to-[#1A120D] p-4 sm:p-5 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.9)]">
        {/* Top Scene Switcher */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {SCENES.map((scene) => {
              const isSelected = scene.id === active;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setActive(scene.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold tracking-wide transition-all cursor-pointer ${
                    isSelected
                      ? "bg-brand text-white shadow-[0_1px_2px_rgba(255,85,0,0.35),0_4px_8px_-2px_rgba(255,85,0,0.35),0_10px_22px_-6px_rgba(255,85,0,0.5)]"
                      : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                  }`}
                >
                  <span className="font-mono-tech mr-1 opacity-75">{scene.code}</span>
                  {scene.label}
                </button>
              );
            })}
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-900 px-2.5 py-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-zinc-300">
            <Box className="h-3 w-3 text-brand" />
            WEBGL 3D
          </span>
        </div>

        {/* Real-Time Three.js 3D Viewport */}
        <div className="relative my-3.5 h-72 sm:h-80 w-full overflow-hidden rounded-2xl border border-white/10 bg-[#070709]">
          <ThreeSportCanvas sceneType={active} />

          {/* Floating Telemetry Overlay */}
          <div className="pointer-events-none absolute left-3.5 top-3.5 rounded-xl border border-white/15 bg-black/75 px-3 py-2 backdrop-blur-md">
            <p className="font-mono-tech text-[10px] font-bold tracking-wider text-zinc-400">
              {current.statLabel}
            </p>
            <p className="font-display text-xl font-extrabold text-brand">
              {current.statValue}
            </p>
          </div>

          <div className="pointer-events-none absolute right-3.5 bottom-3 rounded-lg bg-black/65 px-2.5 py-1 font-mono-tech text-[10px] text-zinc-400 backdrop-blur-xs">
            Move cursor to orbit camera
          </div>
        </div>

        {/* Bottom Venue Action Strip */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-900/90 px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-3.5 w-3.5 text-brand" />
              <span className="text-sm font-bold text-white">{current.venue}</span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">{current.locality}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-sm font-bold text-white">
              {current.price}
            </span>
            <Link
              href={current.href}
              className="inline-flex items-center gap-1 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-hover transition-colors"
            >
              <Zap className="h-3.5 w-3.5" />
              Book
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
