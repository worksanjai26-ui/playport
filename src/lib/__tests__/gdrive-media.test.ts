import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

async function open(mimeType: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.includes("oauth2")) return reply({ access_token: "test", expires_in: 3600 });
      if (url.includes("alt=media")) return new Response("bytes");
      return reply({ id: "file", mimeType });
    })
  );
  const { downloadMediaFromDrive } = await import("@/lib/gdrive-store");
  return downloadMediaFromDrive("file-id-123");
}

describe("files opened from Drive", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("GOOGLE_CLIENT_ID", "test");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "test");
    vi.stubEnv("GOOGLE_REFRESH_TOKEN", "test");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each(["image/webp", "image/gif", "audio/mp4", "audio/webm"])("opens %s", async (type) => {
    expect((await open(type))?.mimeType).toBe(type);
  });

  it.each(["application/json", "text/html", "image/svg+xml"])("never opens %s", async (type) => {
    expect(await open(type)).toBeNull();
  });
});
