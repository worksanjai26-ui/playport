import { compressImage, renameFor } from "@/lib/compress-image";

/**
 * Uploads a file to /api/storage/upload and reports real progress: how many
 * bytes have gone up, then a short "finishing" step while the server saves it.
 */
export type UploadProgress = { stage: "sending"; percent: number; sent: number; total: number } | { stage: "finishing" };

export function uploadWithProgress(
  file: File | Blob,
  onProgress: (p: UploadProgress) => void,
  name = "file"
): Promise<{ ok: boolean; status: number; data: { url?: string; error?: string; storage?: string } }> {
  // Photos are shrunk and turned into WebP on the phone first, so less goes over the network.
  return compressImage(file).then((small) => send(small, file, onProgress, name));
}

function send(
  file: Blob,
  original: File | Blob,
  onProgress: (p: UploadProgress) => void,
  name: string
): Promise<{ ok: boolean; status: number; data: { url?: string; error?: string; storage?: string } }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/storage/upload");
    xhr.upload.onprogress = (e) => {
      if (!e.lengthComputable) return;
      const percent = Math.min(100, Math.round((e.loaded / e.total) * 100));
      onProgress(percent >= 100 ? { stage: "finishing" } : { stage: "sending", percent, sent: e.loaded, total: e.total });
    };
    xhr.upload.onload = () => onProgress({ stage: "finishing" });
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, data });
    };
    xhr.onerror = () => reject(new TypeError("Network error"));
    const form = new FormData();
    const baseName = original instanceof File ? original.name : "photo.jpg";
    form.append(name, file instanceof File ? file : new File([file], renameFor(baseName, file), { type: file.type || "image/jpeg" }));
    onProgress({ stage: "sending", percent: 0, sent: 0, total: file.size });
    xhr.send(form);
  });
}

export function mb(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
