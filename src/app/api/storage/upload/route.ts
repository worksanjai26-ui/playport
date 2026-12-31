import { NextResponse } from "next/server";
import sharp from "sharp";
import { isGoogleDriveConfigured, uploadMediaToDrive } from "@/lib/gdrive-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAdminSession, getAuthenticatedUser } from "@/services/auth.service";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB per upload

/** Voice messages, by the format a phone records in and the bytes such a file starts with. */
const VOICE_TYPES: Record<string, (b: Buffer) => boolean> = {
  "audio/webm": (b) => b.subarray(0, 4).toString("hex") === "1a45dfa3",
  "audio/ogg": (b) => b.subarray(0, 4).toString("latin1") === "OggS",
  "audio/mp4": (b) => b.subarray(4, 8).toString("latin1") === "ftyp",
};
const MAX_VOICE_BYTES = 2 * 1024 * 1024;

export async function POST(request: Request) {
  const [authUser, adminSession] = await Promise.all([
    getAuthenticatedUser(),
    getAdminSession(),
  ]);

  if (!authUser && !adminSession) {
    return NextResponse.json(
      { error: "Please sign in to upload media." },
      { status: 401 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form upload." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const looksRight = VOICE_TYPES[file.type.split(";")[0]];
  const isVoice = looksRight !== undefined;
  if (isVoice && file.size > MAX_VOICE_BYTES) {
    return NextResponse.json({ error: "That voice message is too long. Keep it under 2 minutes." }, { status: 400 });
  }
  if (!isVoice && !ALLOWED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WebP, or GIF image files are allowed." },
      { status: 400 }
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be 10 MB or smaller." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  // Every still photo is stored as WebP, at most 2000px: small to load, sharp on any phone.
  // (The phone usually did this already; this catches the ones that couldn't.) GIFs stay as sent.
  let bytes: Buffer = Buffer.from(arrayBuffer);
  let type = isVoice ? file.type.split(";")[0] : file.type;
  let fileName = file.name;
  if (isVoice) {
    if (!looksRight(bytes)) return NextResponse.json({ error: "That isn't a voice recording. Record it again." }, { status: 400 });
  } else if (type !== "image/gif") {
    try {
      const webp = await sharp(bytes)
        .rotate()
        .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      if (webp.length < bytes.length || type !== "image/webp") {
        bytes = webp;
        type = "image/webp";
        fileName = fileName.replace(/\.[^.]+$/, "") + ".webp";
      }
    } catch {
      return NextResponse.json({ error: "That file doesn't look like a photo. Pick a JPG, PNG or WebP image." }, { status: 400 });
    }
  }

  if (isGoogleDriveConfigured()) {
    const safeName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const uploaded = await uploadMediaToDrive(bytes, type, safeName);
    if (uploaded) {
      return NextResponse.json({
        ok: true,
        storage: "gdrive",
        fileId: uploaded.fileId,
        url: uploaded.url,
      });
    }
  }

  // The database holds information only, so a file Drive didn't take is never saved there instead.
  if (isSupabaseConfigured()) {
    return NextResponse.json(
      { error: `Your ${isVoice ? "voice message" : "photo"} couldn't be saved right now. Try again in a few minutes.` },
      { status: 503 }
    );
  }

  // Fallback for local testing when Drive isn't linked yet (keep reasonable size)
  if (bytes.length > 2 * 1024 * 1024) {
    return NextResponse.json(
      {
        error:
          "Connect your 5 TB Google Drive in the Admin Console to upload images larger than 2 MB.",
      },
      { status: 400 }
    );
  }

  const dataUrl = `data:${type};base64,${bytes.toString("base64")}`;
  return NextResponse.json({
    ok: true,
    storage: "inline-prototype",
    url: dataUrl,
  });
}
