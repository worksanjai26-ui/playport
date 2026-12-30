/** Voice messages: how they're measured. Shared by recording, playing and the server. */
export const VOICE_BAR_COUNT = 24;
export const MAX_VOICE_SECONDS = 120;

export interface VoiceInfo {
  seconds: number;
  /** One digit per bar, 1 (quiet) to 9 (loud). */
  bars: string;
}

/** Turns sound into bars, with the loudest part as the tallest one. */
export function barsFrom(samples: Float32Array): string {
  const size = Math.max(1, Math.floor(samples.length / VOICE_BAR_COUNT));
  const levels = Array.from({ length: VOICE_BAR_COUNT }, (_, i) => {
    let sum = 0;
    for (let j = i * size; j < (i + 1) * size; j++) sum += (samples[j] ?? 0) ** 2;
    return Math.sqrt(sum / size);
  });
  const top = Math.max(...levels);
  return levels.map((l) => (top > 0 ? 1 + Math.round((l / top) * 8) : 1)).join("");
}

/** "0:06" */
export const voiceTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** What the inbox shows for a message without text. */
export const attachmentPreview = (type?: string | null) =>
  type === "AUDIO" ? "Voice message" : type === "IMAGE" ? "Photo" : type === "VIDEO" ? "Video" : "Shared media";
