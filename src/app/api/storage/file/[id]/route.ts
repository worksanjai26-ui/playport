import { NextResponse } from "next/server";
import { downloadMediaFromDrive, isGoogleDriveConfigured } from "@/lib/gdrive-store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !/^[a-zA-Z0-9_-]{8,128}$/.test(id)) {
    return NextResponse.json({ error: "Invalid file ID" }, { status: 400 });
  }

  if (!isGoogleDriveConfigured()) {
    return NextResponse.json(
      { error: "Google Drive storage is not connected." },
      { status: 503 }
    );
  }

  const media = await downloadMediaFromDrive(id);
  if (!media) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  return new NextResponse(media.bytes, {
    status: 200,
    headers: {
      "Content-Type": media.mimeType,
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
