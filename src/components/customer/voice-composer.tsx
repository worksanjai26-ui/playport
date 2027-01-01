"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronUp, Lock, Mic, Pause, Play, Send, Trash2 } from "lucide-react";
import { useVoiceRecorder, type Recording } from "@/hooks/use-voice-recorder";
import { pauseVoiceMessages } from "@/components/customer/voice-message";
import { MAX_VOICE_SECONDS, voiceTime } from "@/lib/voice";
import { CANCEL_AT, letGoDeletes, LOCK_AT, slideWay, type SlideWay } from "@/lib/voice-slide";

/** Shorter than this is a tap, not a hold. */
const TAP_MS = 350;

type Mode = "idle" | "hold" | "locked";

/**
 * Recording a voice message. Tap the microphone to record hands-free, with Delete, Pause, Listen and
 * Send. Or hold it and let go to send; slide left to delete, or up to keep recording without holding.
 */
export function useVoiceComposer({
  visible,
  onSend,
  onError,
}: {
  visible: boolean;
  onSend: (recording: Recording) => Promise<void>;
  onError: (message: string | null) => void;
}) {
  const voice = useVoiceRecorder();
  const { cancel } = voice;
  const [mode, setMode] = useState<Mode>("idle");
  const [slide, setSlide] = useState({ x: 0, y: 0 });
  const finishing = useRef(false);
  const starting = useRef(false);
  /** Goes up when a recording is thrown away, so one that was still starting knows to stop. */
  const thrownAway = useRef(0);
  const press = useRef<{ id: number; x: number; y: number; at: number; dx: number; way: SlideWay } | null>(null);

  const stop = useCallback(() => {
    press.current = null;
    thrownAway.current += 1;
    cancel();
    setMode("idle");
    setSlide({ x: 0, y: 0 });
  }, [cancel]);

  // Going back to the chat list turns the microphone off.
  useEffect(() => {
    if (visible) return;
    const t = window.setTimeout(stop, 0);
    return () => window.clearTimeout(t);
  }, [visible, stop]);

  async function begin(next: "hold" | "locked", mine: typeof press.current) {
    if (starting.current) return;
    starting.current = true;
    const turn = thrownAway.current;
    onError(null);
    pauseVoiceMessages();
    const problem = await voice.start();
    starting.current = false;
    if (problem) {
      stop();
      return onError(problem);
    }
    if (thrownAway.current !== turn) return stop();
    navigator.vibrate?.(12);
    // A tap, or let go while the phone was still asking for the microphone: carry on hands-free.
    setMode(next === "hold" && press.current !== mine ? "locked" : next);
  }

  async function send() {
    // Send shows up where the microphone was, so the second click of a double click lands on it.
    if (mode === "locked" && !voice.paused && (voice.seconds ?? 0) < 0.7) return;
    press.current = null;
    // Two quick taps on Send must not send it twice.
    if (finishing.current) return;
    finishing.current = true;
    const recording = await voice.finish();
    finishing.current = false;
    setMode("idle");
    setSlide({ x: 0, y: 0 });
    if (!recording) return onError("That was too short. Record for at least a second.");
    await onSend(recording);
  }

  const micProps = {
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 || press.current || starting.current || mode !== "idle") return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const mine = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, dx: 0, way: null as SlideWay };
      press.current = mine;
      void begin("hold", mine);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId || mode !== "hold") return;
      const x = Math.min(0, e.clientX - p.x);
      const y = Math.min(0, e.clientY - p.y);
      p.dx = x;
      p.way = slideWay(x, y, p.way);
      if (p.way === "left" && x <= -CANCEL_AT) {
        navigator.vibrate?.(12);
        return stop();
      }
      if (p.way === "up" && y <= -LOCK_AT) {
        navigator.vibrate?.(12);
        press.current = null;
        setSlide({ x: 0, y: 0 });
        return setMode("locked");
      }
      // It follows one direction at a time.
      setSlide(p.way === "left" ? { x, y: 0 } : p.way === "up" ? { x: 0, y } : { x: 0, y: 0 });
    },
    onPointerUp: (e: React.PointerEvent) => {
      const p = press.current;
      if (!p || p.id !== e.pointerId) return;
      if (mode === "hold" && letGoDeletes(p.dx, p.way)) return stop();
      if (mode === "hold" && e.timeStamp - p.at >= TAP_MS) return void send();
      press.current = null;
      setSlide({ x: 0, y: 0 });
      setMode((m) => (m === "hold" ? "locked" : m));
    },
    // A call or another app took the touch: keep what was said, hands-free, unless it was being deleted.
    onPointerCancel: () => {
      const p = press.current;
      if (!p) return;
      if (p.way === "left") return stop();
      press.current = null;
      setSlide({ x: 0, y: 0 });
      if (mode === "hold") setMode("locked");
    },
    // Keyboards and screen readers can't hold, so a press there records hands-free.
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0 && mode === "idle") void begin("locked", null);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };

  return { voice, mode, slide, stop, send, micProps };
}

type Composer = ReturnType<typeof useVoiceComposer>;

/** Bars that move with your voice, newest on the right. */
function LiveWave({ level, still }: { level: () => number; still: boolean }) {
  const [bars, setBars] = useState<number[]>([]);
  useEffect(() => {
    if (still) return;
    const timer = window.setInterval(() => setBars((b) => [...b.slice(-59), level()]), 80);
    return () => window.clearInterval(timer);
  }, [level, still]);
  return (
    <span className="flex h-6 min-w-0 flex-1 items-center justify-end gap-[2.5px] overflow-hidden" aria-hidden>
      {bars.map((l, i) => (
        <span
          key={i}
          className={`w-[2.5px] shrink-0 rounded-full ${still ? "bg-zinc-400" : "bg-brand"}`}
          style={{ height: `${3 + l * 21}px` }}
        />
      ))}
    </span>
  );
}

/** Beside the microphone while it's held: the time, the moving bars and how to cancel. */
export function HoldPanel({ composer }: { composer: Composer }) {
  const { voice, slide } = composer;
  return (
    <div className="animate-fade-in flex h-11 min-w-0 flex-1 items-center gap-2.5 pl-1.5 text-sm text-black" role="status" aria-label="Recording">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-600 motion-safe:animate-pulse" aria-hidden />
      <span className="shrink-0 font-semibold tabular-nums">{voiceTime(voice.seconds ?? 0)}</span>
      <LiveWave level={voice.level} still={voice.paused} />
      <span
        className="mr-2 flex shrink-0 items-center gap-0.5 text-[13px] text-zinc-600"
        style={{ transform: `translateX(${slide.x / 3}px)`, opacity: 1 + slide.x / CANCEL_AT }}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden /> {voice.paused ? "2 min limit" : "Slide to delete"}
      </span>
    </div>
  );
}

/** The microphone. It grows and pulses while held, and follows your finger. */
export function MicButton({ composer }: { composer: Composer }) {
  const { mode, slide, voice, micProps } = composer;
  const held = mode === "hold";
  const ring = useRef<HTMLSpanElement>(null);
  const { level } = voice;

  // The ring grows with your voice.
  useEffect(() => {
    if (!held) return;
    const timer = window.setInterval(() => {
      if (ring.current) ring.current.style.transform = `scale(${1.25 + level() * 0.6})`;
    }, 80);
    return () => window.clearInterval(timer);
  }, [held, level]);

  return (
    <span className="relative h-11 w-11 shrink-0">
      {held && (
        <span
          className="animate-fade-up pointer-events-none absolute bottom-full left-1/2 mb-6 -ml-5 flex w-10 flex-col items-center gap-1 rounded-full border border-black/10 bg-white py-2.5 text-zinc-700 shadow-layered-lg"
          aria-hidden
        >
          <Lock className="h-4 w-4" />
          <ChevronUp className="h-4 w-4 motion-safe:animate-bounce" />
        </span>
      )}
      {held && <span ref={ring} className="pointer-events-none absolute inset-0 rounded-full bg-brand/20 transition-transform duration-100" aria-hidden />}
      <button
        type="button"
        {...micProps}
        aria-label="Record a voice message"
        title={held ? undefined : "Tap to record, or hold and let go to send"}
        className="relative flex h-11 w-11 touch-none items-center justify-center rounded-full bg-brand text-white select-none [-webkit-touch-callout:none] hover:bg-brand-hover active:scale-100 cursor-pointer"
        style={{
          transform: held ? `translate(${slide.x}px, ${slide.y}px) scale(1.25)` : undefined,
          transition: slide.x || slide.y ? "none" : "transform .2s cubic-bezier(0,0,.5,1)",
        }}
      >
        <Mic className="h-[18px] w-[18px]" />
      </button>
    </span>
  );
}

const roundButton =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 text-zinc-700 hover:bg-zinc-100 disabled:opacity-40 cursor-pointer";

/** Hands-free: Delete, Pause or keep recording, Listen while paused, and Send. */
export function LockedPanel({ composer }: { composer: Composer }) {
  const { voice, stop, send } = composer;
  const [playing, setPlaying] = useState(false);
  const player = useRef<{ audio: HTMLAudioElement; url: string } | null>(null);
  const full = (voice.seconds ?? 0) >= MAX_VOICE_SECONDS;

  const hush = useCallback(() => {
    const p = player.current;
    player.current = null;
    if (!p) return;
    p.audio.pause();
    URL.revokeObjectURL(p.url);
    setPlaying(false);
  }, []);
  useEffect(() => hush, [hush]);

  async function listen() {
    if (playing) return hush();
    const blob = await voice.soFar();
    if (!blob) return;
    hush();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    player.current = { audio, url };
    audio.onended = hush;
    setPlaying(true);
    audio.play().catch(hush);
  }

  return (
    <>
      <button type="button" onClick={stop} aria-label="Delete recording" className={roundButton}>
        <Trash2 className="h-[18px] w-[18px]" />
      </button>
      <div className={`animate-fade-in flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-zinc-100 pr-3.5 text-sm text-black ${voice.paused ? "pl-0" : "pl-3.5"}`}>
        {voice.paused ? (
          <button
            type="button"
            onClick={listen}
            aria-label={playing ? "Stop listening" : "Listen to recording"}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-black cursor-pointer"
          >
            {playing ? <Pause className="h-4 w-4 fill-current" strokeWidth={0} /> : <Play className="h-4 w-4 fill-current" strokeWidth={0} />}
          </button>
        ) : (
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-600 motion-safe:animate-pulse" aria-hidden />
        )}
        <LiveWave level={voice.level} still={voice.paused} />
        <span className="shrink-0 tabular-nums">{voiceTime(voice.seconds ?? 0)}</span>
      </div>
      {!full && (
        <button
          type="button"
          onClick={() => {
            hush();
            if (voice.paused) voice.resume();
            else voice.pause();
          }}
          aria-label={voice.paused ? "Keep recording" : "Pause recording"}
          className={roundButton}
        >
          {voice.paused ? <Mic className="h-[18px] w-[18px]" /> : <Pause className="h-[18px] w-[18px] fill-current" strokeWidth={0} />}
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          hush();
          void send();
        }}
        aria-label="Send voice message"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-hover cursor-pointer"
      >
        <Send className="optical-send h-4 w-4" />
      </button>
    </>
  );
}
