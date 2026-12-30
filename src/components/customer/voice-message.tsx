"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { VOICE_BAR_COUNT, voiceTime } from "@/lib/voice";

/** Only one voice message plays at a time. */
let playingNow: HTMLAudioElement | null = null;
function takeTurn(audio: HTMLAudioElement) {
  if (playingNow !== audio) playingNow?.pause();
  playingNow = audio;
}

/** Goes quiet before the microphone turns on. */
export const pauseVoiceMessages = () => playingNow?.pause();

/** A voice message: the sender's photo, play, their name, bars that fill as it plays, and its length. */
export function VoiceMessage({
  url,
  name,
  initial = name.charAt(0),
  photo,
  seconds,
  bars,
}: {
  url: string;
  name: string;
  /** Shown when there's no photo. */
  initial?: string;
  photo?: string | null;
  seconds: number;
  bars?: string | null;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [failed, setFailed] = useState(false);
  const levels = (bars || "").padEnd(VOICE_BAR_COUNT, "3").slice(0, VOICE_BAR_COUNT);
  const filled = seconds > 0 ? (at / seconds) * VOICE_BAR_COUNT : 0;

  // Follow the sound closely, so the bars fill evenly.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setAt(audioRef.current?.currentTime ?? 0), 80);
    return () => window.clearInterval(timer);
  }, [playing]);

  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) return audio.pause();
    takeTurn(audio);
    try {
      await audio.play();
      setFailed(false);
    } catch (err) {
      // Being paused before it could start isn't a failure.
      if (!(err instanceof DOMException && err.name === "AbortError")) setFailed(true);
    }
  }

  return (
    <div className="flex w-[272px] max-w-full items-center gap-2.5 rounded-2xl border border-black/10 bg-white py-2.5 pr-3.5 pl-2.5">
      <audio
        ref={audioRef}
        src={url}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setAt(0);
        }}
      />
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 text-sm font-bold text-zinc-700">
        {photo ? <Image src={photo} alt="" fill sizes="36px" className="object-cover" /> : initial.toUpperCase()}
      </span>
      <button
        type="button"
        onClick={toggle}
        aria-label={`${playing ? "Pause" : "Play"} voice message from ${name}, ${voiceTime(seconds)}`}
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors after:absolute after:-inset-1 hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black cursor-pointer"
      >
        {playing ? <Pause className="h-4 w-4 fill-current" strokeWidth={0} /> : <Play className="ml-0.5 h-4 w-4 fill-current" strokeWidth={0} />}
      </button>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] leading-4 font-bold text-black">{name}</span>
        {failed ? (
          <span role="alert" className="mt-0.5 block text-xs text-red-700">
            Can&apos;t play this. Try again.
          </span>
        ) : (
          <span className="mt-1 flex h-4 items-center gap-[2.5px]" aria-hidden>
            {[...levels].map((l, i) => (
              <span
                key={i}
                className={`w-[2.5px] shrink-0 rounded-full transition-colors duration-150 ${i < filled ? "bg-brand" : "bg-zinc-300"}`}
                style={{ height: `${3 + (Number(l) || 1) * 1.4}px` }}
              />
            ))}
          </span>
        )}
      </span>
      <span className="shrink-0 text-xs text-zinc-600 tabular-nums">{voiceTime(playing || at > 0 ? at : seconds)}</span>
    </div>
  );
}
