import { NextResponse } from "next/server";
import { isGoogleDriveConfigured, uploadMediaToDrive } from "@/lib/gdrive-store";
import { getAdminSession, getAuthenticatedUser } from "@/services/auth.service";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB per upload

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

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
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
  const bytes = Buffer.from(arrayBuffer);

  if (isGoogleDriveConfigured()) {
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const uploaded = await uploadMediaToDrive(bytes, file.type, safeName);
    if (uploaded) {
      return NextResponse.json({
        ok: true,
        storage: "gdrive",
        fileId: uploaded.fileId,
        url: uploaded.url,
      });
    }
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

  const dataUrl = `data:${file.type};base64,${bytes.toString("base64")}`;
  return NextResponse.json({
    ok: true,
    storage: "inline-prototype",
    url: dataUrl,
  });
}
