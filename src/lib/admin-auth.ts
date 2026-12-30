import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import { cookies } from "next/headers";
import {
  isGoogleDriveConfigured,
  readDriveJson,
  writeDriveJson,
} from "@/lib/gdrive-store";
import { adminSiteEmail, isAdminSite } from "@/lib/admin-site";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const ADMIN_COOKIE_NAME = "pp_admin_session";
const DRIVE_ALLOWLIST_FILE = "playport-admin-allowlist.json";
const RUNTIME_ADMIN_STORE = path.join(
  process.env.VERCEL ? "/tmp" : process.cwd(),
  ".playport-admin-allowlist.json"
);

function getSessionSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET;
  if (configured && configured.length >= 16) return configured;
  if (isAdminSite()) throw new Error("ADMIN_SESSION_SECRET is missing.");
  // Ephemeral deterministic fallback per process if env secret isn't set yet
  return crypto
    .createHash("sha256")
    .update(process.env.ADMIN_LOCAL_PASSWORD_HASH ?? process.cwd())
    .digest("hex");
}

function getEnvAllowlist(): string[] {
  const raw = process.env.ADMIN_ALLOWLIST_EMAILS ?? "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function readLocalExtraEmails(): string[] {
  try {
    if (!fs.existsSync(RUNTIME_ADMIN_STORE)) return [];
    const parsed = JSON.parse(fs.readFileSync(RUNTIME_ADMIN_STORE, "utf8"));
    if (Array.isArray(parsed?.emails)) {
      return parsed.emails
        .map((e: unknown) => String(e).trim().toLowerCase())
        .filter(Boolean);
    }
  } catch {
    // ignore read errors
  }
  return [];
}

function writeLocalExtraEmails(emails: string[]) {
  try {
    fs.writeFileSync(
      RUNTIME_ADMIN_STORE,
      JSON.stringify({ emails: [...new Set(emails)] }, null, 2),
      "utf8"
    );
  } catch {
    // ignore write errors in read-only runtimes
  }
}

/**
 * Returns every authorized Admin email across server environment variables,
 * Supabase platform_settings (when configured), and runtime local storage.
 * Read once per page load.
 */
export const getAdminAllowlistEmails = cache(async (): Promise<{
  primaryEmails: string[];
  extraEmails: string[];
  allEmails: string[];
}> => {
  // The admin link has one account, whatever the shared database lists.
  if (isAdminSite()) {
    const only = [adminSiteEmail()].filter(Boolean);
    return { primaryEmails: only, extraEmails: [], allEmails: only };
  }
  const primaryEmails = getEnvAllowlist();
  let extraEmails = readLocalExtraEmails();

  if (isSupabaseConfigured()) {
    try {
      const adminClient = createAdminSupabaseClient();
      if (adminClient) {
        const { data } = await adminClient
          .from("platform_settings")
          .select("value")
          .eq("key", "admin_allowlist_emails")
          .maybeSingle();

        if (Array.isArray(data?.value)) {
          extraEmails = data.value
            .map((e: unknown) => String(e).trim().toLowerCase())
            .filter(Boolean);
        }
      }
    } catch {
      // fall back cleanly to local runtime allowlist
    }
  } else if (isGoogleDriveConfigured()) {
    const driveList = await readDriveJson<{ emails?: unknown[] }>(DRIVE_ALLOWLIST_FILE);
    if (Array.isArray(driveList?.emails)) {
      extraEmails = driveList.emails
        .map((e) => String(e).trim().toLowerCase())
        .filter(Boolean);
      writeLocalExtraEmails(extraEmails);
    }
  }

  const allEmails = [...new Set([...primaryEmails, ...extraEmails])];
  return { primaryEmails, extraEmails, allEmails };
});

export async function isAllowlistedAdminEmail(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const { allEmails } = await getAdminAllowlistEmails();
  return allEmails.includes(normalized);
}

export async function addAdminAllowlistEmail(email: string): Promise<{
  emails: string[];
}> {
  const normalized = email.trim().toLowerCase();
  const { primaryEmails, extraEmails, allEmails } = await getAdminAllowlistEmails();

  if (allEmails.includes(normalized)) {
    return { emails: allEmails };
  }

  const nextExtra = [...new Set([...extraEmails, normalized])];
  writeLocalExtraEmails(nextExtra);

  if (isGoogleDriveConfigured() && !isSupabaseConfigured()) {
    await writeDriveJson(DRIVE_ALLOWLIST_FILE, { emails: nextExtra });
  }

  if (isSupabaseConfigured()) {
    try {
      const adminClient = createAdminSupabaseClient();
      if (adminClient) {
        await adminClient.from("platform_settings").upsert({
          key: "admin_allowlist_emails",
          value: nextExtra,
          description: "Authorized PlayPort administrator email allowlist",
        });

        // If user already exists in public.users, grant ADMIN role automatically
        const { data: userRow } = await adminClient
          .from("users")
          .select("id")
          .ilike("email", normalized)
          .maybeSingle();
        if (userRow?.id) {
          await adminClient.from("user_roles").upsert(
            { user_id: userRow.id, role: "ADMIN" },
            { onConflict: "user_id,role" }
          );
        }
      }
    } catch {
      // Ignore if platform_settings/service role unavailable
    }
  }

  return { emails: [...new Set([...primaryEmails, ...nextExtra])] };
}

export async function removeAdminAllowlistEmail(email: string): Promise<{
  removed: boolean;
  reason?: string;
  emails: string[];
}> {
  const normalized = email.trim().toLowerCase();
  const { primaryEmails, extraEmails } = await getAdminAllowlistEmails();

  if (primaryEmails.includes(normalized)) {
    return {
      removed: false,
      reason: "Primary root admin configured in environment cannot be removed.",
      emails: [...new Set([...primaryEmails, ...extraEmails])],
    };
  }

  const nextExtra = extraEmails.filter((e) => e !== normalized);
  writeLocalExtraEmails(nextExtra);

  if (isGoogleDriveConfigured() && !isSupabaseConfigured()) {
    await writeDriveJson(DRIVE_ALLOWLIST_FILE, { emails: nextExtra });
  }

  if (isSupabaseConfigured()) {
    try {
      const adminClient = createAdminSupabaseClient();
      if (adminClient) {
        await adminClient.from("platform_settings").upsert({
          key: "admin_allowlist_emails",
          value: nextExtra,
          description: "Authorized PlayPort administrator email allowlist",
        });
      }
    } catch {
      // Ignore if unavailable
    }
  }

  return {
    removed: true,
    emails: [...new Set([...primaryEmails, ...nextExtra])],
  };
}

/**
 * Constant-time verification against ADMIN_LOCAL_PASSWORD_HASH (`salt:scryptHex`)
 * configured in .env.local / server environment variables.
 */
export function verifyLocalAdminPassword(password: string): boolean {
  const stored = process.env.ADMIN_LOCAL_PASSWORD_HASH;
  if (!stored || !stored.includes(":")) return false;
  const [salt, hexHash] = stored.split(":");
  if (!salt || !hexHash) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSignedAdminToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      email: email.trim().toLowerCase(),
      exp: Date.now() + 12 * 60 * 60 * 1000, // 12 hours
    })
  ).toString("base64url");

  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("base64url");

  return `${payload}.${sig}`;
}

export function verifySignedAdminToken(token: string): { email: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;

  try {
    const expected = crypto
      .createHmac("sha256", getSessionSecret())
      .update(payload)
      .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { email?: string; exp?: number };

    if (!decoded.email || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return { email: decoded.email.toLowerCase() };
  } catch {
    return null;
  }
}

export async function getAdminCookieSession(): Promise<{ email: string } | null> {
  const store = await cookies();
  const raw = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!raw) return null;
  const verified = verifySignedAdminToken(raw);
  if (!verified) return null;
  const stillAllowed = await isAllowlistedAdminEmail(verified.email);
  return stillAllowed ? verified : null;
}
