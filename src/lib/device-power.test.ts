import { afterEach, describe, expect, it, vi } from "vitest";
import { LITE_BOOT_SCRIPT, LITE_KEY, scrollWasSlow } from "./device-power";

const frames = (fast: number, slow: number) => [...Array(fast).fill(16), ...Array(slow).fill(70)];

describe("scrollWasSlow", () => {
  it("flags a scroll that keeps stuttering", () => expect(scrollWasSlow(frames(20, 10))).toBe(true));
  it("lets a few stutters pass", () => expect(scrollWasSlow(frames(40, 4))).toBe(false));
  it("does not count battery saver (30 frames a second) as slow", () =>
    expect(scrollWasSlow(Array(60).fill(33.4))).toBe(false));
  it("does not judge a tiny scroll or a screen that was off", () => {
    expect(scrollWasSlow(Array(5).fill(90))).toBe(false);
    expect(scrollWasSlow(Array(30).fill(5000))).toBe(false);
  });
});

describe("the boot script", () => {
  afterEach(() => vi.unstubAllGlobals());
  const boots = (nav: object, saved: string | null = null) => {
    let lite = false;
    vi.stubGlobal("navigator", nav);
    vi.stubGlobal("localStorage", { getItem: (k: string) => (k === LITE_KEY ? saved : null) });
    vi.stubGlobal("document", { documentElement: { setAttribute: (k: string) => (lite = k === "data-lite") } });
    new Function(LITE_BOOT_SCRIPT)();
    return lite;
  };
  it("is light on weak devices and with data saver", () => {
    expect(boots({ deviceMemory: 2, hardwareConcurrency: 8 })).toBe(true);
    expect(boots({ deviceMemory: 8, hardwareConcurrency: 2 })).toBe(true);
    expect(boots({ deviceMemory: 8, hardwareConcurrency: 8, connection: { saveData: true } })).toBe(true);
  });
  it("keeps the full look on strong devices and on iPhones, which don't say", () => {
    expect(boots({ deviceMemory: 8, hardwareConcurrency: 8, connection: { saveData: false } })).toBe(false);
    expect(boots({ hardwareConcurrency: 6 })).toBe(false);
  });
  it("remembers a device that was found to be slow, until it runs out", () => {
    expect(boots({ hardwareConcurrency: 6 }, String(Date.now() + 1000))).toBe(true);
    expect(boots({ hardwareConcurrency: 6 }, String(Date.now() - 1000))).toBe(false);
  });
});
