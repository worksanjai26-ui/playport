/**
 * Shrinks a photo on the phone before it uploads: at most 2000px on the long side,
 * saved as WebP (JPEG on the few browsers that can't make WebP). A 6 MB camera photo
 * usually comes out around 300 KB, so it uploads in seconds and loads fast for everyone.
 * GIFs (which may move) and files that are already small are left as they are.
 */
export async function compressImage(file: Blob, { maxSide = 2000, quality = 0.82 } = {}): Promise<Blob> {
  if (typeof window === "undefined" || !file.type.startsWith("image/") || file.type === "image/gif") return file;
  if (file.size < 150 * 1024 && file.type === "image/webp") return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file;
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  let out = await encode("image/webp");
  // Older Safari returns PNG when it can't make WebP; JPEG is smaller than that.
  if (!out || out.type !== "image/webp") out = await encode("image/jpeg");
  return out && out.size < file.size ? out : file;
}

/** The file name to match the new format: "IMG_2041.HEIC" → "IMG_2041.webp". */
export function renameFor(name: string, blob: Blob) {
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : blob.type === "image/png" ? "png" : null;
  return ext ? name.replace(/\.[^.]+$/, "") + "." + ext : name;
}
