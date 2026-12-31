import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const TOKEN_STORE_PATH = path.join(
  process.env.VERCEL ? "/tmp" : process.cwd(),
  ".playport-gdrive-token.json"
);

const DEFAULT_FOLDER_NAME = "PlayPort-Prototype-Storage";

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

let cachedAccessToken: CachedToken | null = null;
let cachedFolderId: string | null = null;

function readStoredDriveConfig(): {
  refreshToken?: string;
  folderId?: string;
  connectedEmail?: string;
} {
  try {
    if (!fs.existsSync(TOKEN_STORE_PATH)) return {};
    return JSON.parse(fs.readFileSync(TOKEN_STORE_PATH, "utf8")) as {
      refreshToken?: string;
      folderId?: string;
      connectedEmail?: string;
    };
  } catch {
    return {};
  }
}

export function saveStoredDriveConfig(update: {
  refreshToken?: string;
  folderId?: string;
  connectedEmail?: string;
}) {
  const prev = readStoredDriveConfig();
  const next = { ...prev, ...update };
  try {
    fs.writeFileSync(TOKEN_STORE_PATH, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // ignore in read-only runtimes
  }
}

export function getGoogleOAuthClientConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "";
  return {
    clientId,
    clientSecret,
    hasClient: Boolean(clientId && clientSecret),
  };
}

export function getGoogleRefreshToken(): string {
  // The label or the folder line often gets pasted along with the key, so take just the key.
  const pasted = process.env.GOOGLE_REFRESH_TOKEN?.trim();
  const envToken = pasted?.match(/1\/\/[\w-]+/)?.[0] ?? pasted;
  if (envToken) return envToken;
  return readStoredDriveConfig().refreshToken?.trim() ?? "";
}

export function getGoogleDriveStatus() {
  const { hasClient } = getGoogleOAuthClientConfig();
  const envRefresh = Boolean(process.env.GOOGLE_REFRESH_TOKEN?.trim());
  const stored = readStoredDriveConfig();
  const connected = Boolean(hasClient && (envRefresh || stored.refreshToken));
  return {
    hasOAuthClient: hasClient,
    connected,
    hasEnvRefreshToken: envRefresh,
    connectedEmail: stored.connectedEmail ?? null,
    folderId: process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || stored.folderId || null,
  };
}

export function isGoogleDriveConfigured(): boolean {
  return getGoogleDriveStatus().connected;
}

export async function getGoogleDriveAccessToken(): Promise<string | null> {
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt - 60_000) {
    return cachedAccessToken.accessToken;
  }

  const { clientId, clientSecret, hasClient } = getGoogleOAuthClientConfig();
  const refreshToken = getGoogleRefreshToken();
  if (!hasClient || !refreshToken) return null;

  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      // Google's short reason only, such as "invalid_grant". Never the key.
      const { error } = (await res.json().catch(() => ({}))) as { error?: string };
      console.error("Google Drive refused the saved permission:", res.status, error ?? "no reason given");
      return null;
    }
    const data = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!data.access_token) return null;

    cachedAccessToken = {
      accessToken: data.access_token,
      expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
    };
    return data.access_token;
  } catch {
    return null;
  }
}

export async function ensureDriveFolder(accessToken: string): Promise<string | null> {
  const explicit =
    process.env.GOOGLE_DRIVE_FOLDER_ID?.trim() || readStoredDriveConfig().folderId;
  if (explicit) return explicit;
  if (cachedFolderId) return cachedFolderId;

  try {
    const q = `name='${DEFAULT_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
    const listUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)&pageSize=1`;
    const searchRes = await fetch(listUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });
    if (searchRes.ok) {
      const json = (await searchRes.json()) as { files?: Array<{ id: string }> };
      const existingId = json.files?.[0]?.id;
      if (existingId) {
        cachedFolderId = existingId;
        saveStoredDriveConfig({ folderId: existingId });
        return existingId;
      }
    }

    const createRes = await fetch("https://www.googleapis.com/drive/v3/files?fields=id", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: DEFAULT_FOLDER_NAME,
        mimeType: "application/vnd.google-apps.folder",
      }),
      cache: "no-store",
    });
    if (!createRes.ok) return null;
    const created = (await createRes.json()) as { id?: string };
    if (created.id) {
      cachedFolderId = created.id;
      saveStoredDriveConfig({ folderId: created.id });
      return created.id;
    }
  } catch {
    return null;
  }
  return null;
}

async function findDriveFileByName(
  accessToken: string,
  folderId: string,
  filename: string
): Promise<string | null> {
  const safeName = filename.replace(/'/g, "\\'");
  const q = `name='${safeName}' and '${folderId}' in parents and trashed=false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=1`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { files?: Array<{ id: string }> };
  return data.files?.[0]?.id ?? null;
}

export async function readDriveJson<T>(filename: string): Promise<T | null> {
  const accessToken = await getGoogleDriveAccessToken();
  if (!accessToken) return null;

  const folderId = await ensureDriveFolder(accessToken);
  if (!folderId) return null;

  const fileId = await findDriveFileByName(accessToken, folderId, filename);
  if (!fileId) return null;

  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function writeDriveJson(filename: string, payload: unknown): Promise<boolean> {
  const accessToken = await getGoogleDriveAccessToken();
  if (!accessToken) return false;

  const folderId = await ensureDriveFolder(accessToken);
  if (!folderId) return false;

  const bodyBytes = Buffer.from(JSON.stringify(payload, null, 2), "utf8");
  const existingId = await findDriveFileByName(accessToken, folderId, filename);

  try {
    if (existingId) {
      const res = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingId)}?uploadType=media`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: bodyBytes,
          cache: "no-store",
        }
      );
      return res.ok;
    }

    return Boolean(await uploadMultipartToDrive(accessToken, folderId, filename, "application/json", bodyBytes));
  } catch {
    return false;
  }
}

async function uploadMultipartToDrive(
  accessToken: string,
  folderId: string,
  filename: string,
  mimeType: string,
  bytes: Buffer
): Promise<string | null> {
  const boundary = `playport_${crypto.randomBytes(12).toString("hex")}`;
  const metadataPart = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({
      name: filename,
      parents: [folderId],
    })}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    "utf8"
  );
  const endingPart = Buffer.from(`\r\n--${boundary}--`, "utf8");
  const multipartBody = Buffer.concat([metadataPart, bytes, endingPart]);

  const res = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
      cache: "no-store",
    }
  );
  if (!res.ok) return null;
  const created = (await res.json()) as { id?: string };
  return created.id ?? null;
}

export async function uploadMediaToDrive(
  bytes: Buffer,
  mimeType: string,
  filename: string
): Promise<{ fileId: string; url: string } | null> {
  const accessToken = await getGoogleDriveAccessToken();
  if (!accessToken) return null;

  const folderId = await ensureDriveFolder(accessToken);
  if (!folderId) return null;

  const fileId = await uploadMultipartToDrive(
    accessToken,
    folderId,
    filename,
    mimeType,
    bytes
  );
  if (!fileId) return null;
  return {
    fileId,
    url: `/api/storage/file/${encodeURIComponent(fileId)}`,
  };
}

export async function downloadMediaFromDrive(fileId: string): Promise<{
  bytes: ArrayBuffer;
  mimeType: string;
} | null> {
  const accessToken = await getGoogleDriveAccessToken();
  if (!accessToken) return null;

  try {
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,mimeType,trashed`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );
    if (!metaRes.ok) return null;
    const meta = (await metaRes.json()) as { mimeType?: string; trashed?: boolean };
    if (meta.trashed) return null;
    // File links are public. The folder also holds account records, so only photos and sound may leave it.
    if (!/^(image\/(jpeg|png|webp|gif)|audio\/(webm|ogg|mp4))$/.test(meta.mimeType ?? "")) return null;

    const mediaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );
    if (!mediaRes.ok) return null;

    return {
      bytes: await mediaRes.arrayBuffer(),
      mimeType: meta.mimeType ?? "application/octet-stream",
    };
  } catch {
    return null;
  }
}

export function createDriveOAuthState(adminEmail: string): string {
  const secret =
    process.env.ADMIN_SESSION_SECRET ||
    crypto.createHash("sha256").update(process.cwd()).digest("hex");
  const payload = Buffer.from(
    JSON.stringify({ email: adminEmail, exp: Date.now() + 10 * 60 * 1000 })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDriveOAuthState(state: string | null, expectedEmail: string): boolean {
  if (!state) return false;
  const parts = state.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const secret =
    process.env.ADMIN_SESSION_SECRET ||
    crypto.createHash("sha256").update(process.cwd()).digest("hex");
  try {
    const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email?: string;
      exp?: number;
    };
    return (
      Boolean(decoded.exp && decoded.exp > Date.now()) &&
      decoded.email?.toLowerCase() === expectedEmail.toLowerCase()
    );
  } catch {
    return false;
  }
}
