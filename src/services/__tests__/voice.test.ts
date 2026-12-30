import { describe, expect, it } from "vitest";
import { VOICE_BAR_COUNT, attachmentPreview, barsFrom, voiceTime } from "@/lib/voice";
import { sendMessageSchema } from "@/lib/validations";

describe("voice messages", () => {
  it("makes one bar per part, tallest where it's loudest", () => {
    const sound = new Float32Array(2400).map((_, i) => (i < 1200 ? 0.1 : 0.8));
    const bars = barsFrom(sound);
    expect(bars).toMatch(new RegExp(`^[1-9]{${VOICE_BAR_COUNT}}$`));
    expect(bars.at(-1)).toBe("9");
    expect(Number(bars[0])).toBeLessThan(4);
    expect(barsFrom(new Float32Array())).toBe("1".repeat(VOICE_BAR_COUNT));
  });

  it("writes the length and inbox text", () => {
    expect([voiceTime(6), voiceTime(75.9)]).toEqual(["0:06", "1:15"]);
    expect(attachmentPreview("AUDIO")).toBe("Voice message");
  });

  it("needs a length and bars, and only for voice messages", () => {
    const voice = { seconds: 6, bars: "5".repeat(VOICE_BAR_COUNT) };
    const base = { conversationId: "c", attachmentUrl: "/x", attachmentType: "AUDIO" };
    expect(sendMessageSchema.safeParse({ ...base, voice }).success).toBe(true);
    expect(sendMessageSchema.safeParse(base).success).toBe(false);
    expect(sendMessageSchema.safeParse({ ...base, voice: { ...voice, seconds: 500 } }).success).toBe(false);
    expect(sendMessageSchema.safeParse({ conversationId: "c", body: "hi" }).success).toBe(true);
  });
});
