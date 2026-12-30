"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_VOICE_SECONDS, barsFrom, type VoiceInfo } from "@/lib/voice";

/** Phones differ in what they can record; the first one they support is used. */
const FORMATS = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

export interface Recording extends VoiceInfo {
  file: File;
}

interface Live {
  recorder: MediaRecorder;
  chunks: Blob[];
  /** Time recorded before the last pause, and when it last started again (null while paused). */
  before: number;
  since: number | null;
  timer: number;
  ctx: AudioContext | null;
  analyser: AnalyserNode | null;
}

const spokenMs = (r: Live) => r.before + (r.since === null ? 0 : Date.now() - r.since);

/** Listens to the microphone's loudness for the moving bars. Recording works without it. */
function listen(stream: MediaStream): Pick<Live, "ctx" | "analyser"> {
  try {
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    void ctx.resume();
    return { ctx, analyser };
  } catch {
    return { ctx: null, analyser: null };
  }
}

/** Records the microphone. `seconds` counts up while recording and is null otherwise. */
export function useVoiceRecorder() {
  const [seconds, setSeconds] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const live = useRef<Live | null>(null);
  const gone = useRef(false);

  const cancel = useCallback(() => {
    const r = live.current;
    live.current = null;
    if (r) {
      window.clearInterval(r.timer);
      if (r.recorder.state !== "inactive") r.recorder.stop();
      r.recorder.stream.getTracks().forEach((t) => t.stop());
      void r.ctx?.close();
    }
    if (!gone.current) {
      setSeconds(null);
      setPaused(false);
    }
  }, []);

  // Leaving the chat turns the microphone off.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      cancel();
    };
  }, [cancel]);

  /** Starts recording. Returns why it couldn't, or null. */
  async function start(): Promise<string | null> {
    if (live.current) return null;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return "This browser can't record voice messages.";
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      return err instanceof DOMException && err.name === "NotFoundError"
        ? "No microphone found. Connect one and try again."
        : "Allow the microphone for PlayPort in your browser settings, then try again.";
    }
    if (gone.current || live.current) {
      stream.getTracks().forEach((t) => t.stop());
      return null;
    }
    const mimeType = FORMATS.find((f) => MediaRecorder.isTypeSupported(f));
    const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    recorder.start(1000);
    const timer = window.setInterval(() => {
      const r = live.current;
      if (!r || r.since === null) return;
      const past = spokenMs(r) / 1000;
      setSeconds(Math.min(past, MAX_VOICE_SECONDS));
      // At the limit recording stops, and what was said waits to be sent.
      if (past >= MAX_VOICE_SECONDS) {
        window.clearInterval(timer);
        r.before = MAX_VOICE_SECONDS * 1000;
        r.since = null;
        if (recorder.state !== "inactive") recorder.stop();
        stream.getTracks().forEach((t) => t.stop());
        setPaused(true);
      }
    }, 200);
    live.current = { recorder, chunks, before: 0, since: Date.now(), timer, ...listen(stream) };
    setSeconds(0);
    setPaused(false);
    return null;
  }

  function pause() {
    const r = live.current;
    if (!r || r.recorder.state !== "recording") return;
    r.recorder.pause();
    r.before = spokenMs(r);
    r.since = null;
    setSeconds(r.before / 1000);
    setPaused(true);
  }

  function resume() {
    const r = live.current;
    if (!r || r.recorder.state !== "paused") return;
    r.recorder.resume();
    r.since = Date.now();
    setPaused(false);
  }

  /** What's been recorded so far, for listening while paused. */
  async function soFar(): Promise<Blob | null> {
    const r = live.current;
    if (!r) return null;
    if (r.recorder.state === "paused") {
      await new Promise<void>((resolve) => {
        r.recorder.addEventListener("dataavailable", () => resolve(), { once: true });
        r.recorder.requestData();
      });
    }
    return new Blob(r.chunks, { type: (r.recorder.mimeType || "audio/webm").split(";")[0] });
  }

  /** How loud it is right now, 0 to 1. */
  const level = useCallback(() => {
    const r = live.current;
    if (!r?.analyser || r.since === null) return 0;
    const wave = new Uint8Array(r.analyser.fftSize);
    r.analyser.getByteTimeDomainData(wave);
    const loud = Math.sqrt(wave.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / wave.length);
    return Math.min(1, loud * 5);
  }, []);

  /** Stops and gives back the recording, or null when it was too short to hear. */
  async function finish(): Promise<Recording | null> {
    const r = live.current;
    if (!r) return null;
    const { recorder, chunks } = r;
    const spoken = Math.min(spokenMs(r) / 1000, MAX_VOICE_SECONDS);
    if (recorder.state !== "inactive") {
      await new Promise<void>((resolve) => {
        recorder.addEventListener("stop", () => resolve(), { once: true });
        recorder.stop();
      });
    }
    cancel();
    const type = (recorder.mimeType || "audio/webm").split(";")[0];
    const blob = new Blob(chunks, { type });
    if (blob.size === 0 || spoken < 0.7) return null;
    let info: VoiceInfo = { seconds: Math.max(1, Math.round(spoken)), bars: barsFrom(new Float32Array()) };
    try {
      const ctx = new AudioContext();
      const sound = await ctx.decodeAudioData(await blob.arrayBuffer());
      info = { seconds: Math.max(1, Math.round(sound.duration)), bars: barsFrom(sound.getChannelData(0)) };
      void ctx.close();
    } catch {
      // Can't be measured on this phone: the timer's length and flat bars are used.
    }
    return { file: new File([blob], `voice.${type === "audio/mp4" ? "m4a" : type === "audio/ogg" ? "ogg" : "webm"}`, { type }), ...info };
  }

  return { seconds, paused, start, pause, resume, soFar, level, finish, cancel };
}
