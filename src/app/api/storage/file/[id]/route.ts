import { NextResponse } from "next/server";
import { downloadMediaFromDrive, isGoogleDriveConfigured } from "@/lib/gdrive-store";

export async function GET(
  request: Request,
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

  // iPhones ask for sound in pieces and won't play it otherwise.
  const total = media.bytes.byteLength;
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range) {
    const from = Number(range[1]);
    const to = Math.min(range[2] ? Number(range[2]) : total - 1, total - 1);
    if (from > to) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    return new NextResponse(media.bytes.slice(from, to + 1), {
      status: 206,
      headers: {
        "Content-Type": media.mimeType,
        "Content-Range": `bytes ${from}-${to}/${total}`,
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  return new NextResponse(media.bytes, {
    status: 200,
    headers: {
      "Content-Type": media.mimeType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
