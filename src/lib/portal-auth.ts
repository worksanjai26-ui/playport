import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import type { CommunityPost } from "@/types";

export const USER_COOKIE_NAME = "pp_user_session";

const ACCOUNTS_PATH = path.join(
  process.env.VERCEL ? "/tmp" : process.cwd(),
  ".playport-portal-accounts.json"
);

const POSTS_PATH = path.join(
  process.env.VERCEL ? "/tmp" : process.cwd(),
  ".playport-portal-posts.json"
);

export type PortalAccountRole = "CUSTOMER" | "OWNER";

export interface LocalPortalAccount {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: PortalAccountRole;
  businessName?: string;
  passwordHash: string;
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
}

interface UserCookiePayload {
  userId: string;
  email: string;
  fullName: string;
  role: PortalAccountRole;
  exp: number;
}

function getSecret(): string {
  const configured = process.env.ADMIN_SESSION_SECRET;
  if (configured && configured.length >= 16) return configured;
  return crypto
    .createHash("sha256")
    .update(process.env.ADMIN_LOCAL_PASSWORD_HASH ?? process.cwd())
    .digest("hex");
}

export function hashPortalPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPortalPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(keyHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSignedUserToken(input: {
  userId: string;
  email: string;
  fullName: string;
  role: PortalAccountRole;
}): string {
  const payload: UserCookiePayload = {
    userId: input.userId,
    email: input.email.trim().toLowerCase(),
    fullName: input.fullName,
    role: input.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySignedUserToken(token: string | undefined): UserCookiePayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSecret())
      .update(encoded)
      .digest("base64url");
    const sigBuf = Buffer.from(sig, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as UserCookiePayload;

    if (!payload.email || !payload.userId || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    if (payload.role !== "CUSTOMER" && payload.role !== "OWNER") return null;
    return payload;
  } catch {
    return null;
  }
}

export async function getUserCookieSession(): Promise<UserCookiePayload | null> {
  try {
    const store = await cookies();
    const raw = store.get(USER_COOKIE_NAME)?.value;
    const session = verifySignedUserToken(raw);
    if (!session) return null;

    const accounts = readLocalPortalAccounts();
    const matching = accounts.find(
      (a) => a.id === session.userId || a.email.toLowerCase() === session.email.toLowerCase()
    );
    // If the account exists in our local store and was suspended or deleted, reject
    if (accounts.length > 0 && matching && matching.status !== "ACTIVE") {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function readLocalPortalAccounts(): LocalPortalAccount[] {
  try {
    if (!fs.existsSync(ACCOUNTS_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_PATH, "utf8"));
    return Array.isArray(parsed) ? (parsed as LocalPortalAccount[]) : [];
  } catch {
    return [];
  }
}

function writeLocalPortalAccounts(accounts: LocalPortalAccount[]) {
  try {
    fs.writeFileSync(ACCOUNTS_PATH, JSON.stringify(accounts, null, 2), "utf8");
  } catch {
    // ignore read-only errors
  }
}

export function registerLocalPortalAccount(input: {
  email: string;
  fullName: string;
  phone: string;
  password: string;
  role: PortalAccountRole;
  businessName?: string;
}): { ok: true; account: LocalPortalAccount } | { ok: false; error: string } {
  const normalizedEmail = input.email.trim().toLowerCase();
  const accounts = readLocalPortalAccounts();

  if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: "An account with this email already exists. Please sign in." };
  }

  const prefix = input.role === "OWNER" ? "owner" : "usr";
  const account: LocalPortalAccount = {
    id: `${prefix}-${crypto.randomUUID().slice(0, 8)}`,
    email: normalizedEmail,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    role: input.role,
    businessName: input.businessName?.trim() || undefined,
    passwordHash: hashPortalPassword(input.password),
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  accounts.unshift(account);
  writeLocalPortalAccounts(accounts);
  return { ok: true, account };
}

export function authenticateLocalPortalAccount(
  email: string,
  password: string,
  portal: "USER" | "OWNER"
): { ok: true; account: LocalPortalAccount } | { ok: false; error: string; status: number } {
  const normalizedEmail = email.trim().toLowerCase();
  const accounts = readLocalPortalAccounts();
  const match = accounts.find((a) => a.email.toLowerCase() === normalizedEmail);

  if (!match) {
    return {
      ok: false,
      error: "No account found with this email. Please create an account first.",
      status: 401,
    };
  }

  if (match.status !== "ACTIVE") {
    return {
      ok: false,
      error: "This account has been suspended by an administrator.",
      status: 403,
    };
  }

  if (!verifyPortalPassword(password, match.passwordHash)) {
    return { ok: false, error: "Incorrect email or password.", status: 401 };
  }

  if (portal === "USER" && match.role === "OWNER") {
    return {
      ok: false,
      error: "This account belongs to an Arena Owner. Switch to the Arena Owner tab to sign in.",
      status: 403,
    };
  }

  if (portal === "OWNER" && match.role === "CUSTOMER") {
    return {
      ok: false,
      error: "This account is registered as a Player/User. Switch to the User tab to sign in.",
      status: 403,
    };
  }

  return { ok: true, account: match };
}

export function removeLocalPortalAccountByIdOrEmail(idOrEmail: string): void {
  const needle = idOrEmail.trim().toLowerCase();
  const accounts = readLocalPortalAccounts();
  const next = accounts.filter(
    (a) => a.id.toLowerCase() !== needle && a.email.toLowerCase() !== needle
  );
  if (next.length !== accounts.length) {
    writeLocalPortalAccounts(next);
  }
}

export function setLocalPortalAccountStatus(
  idOrEmail: string,
  status: "ACTIVE" | "SUSPENDED"
): void {
  const needle = idOrEmail.trim().toLowerCase();
  const accounts = readLocalPortalAccounts();
  let changed = false;
  const next = accounts.map((a) => {
    if (a.id.toLowerCase() === needle || a.email.toLowerCase() === needle) {
      changed = true;
      return { ...a, status };
    }
    return a;
  });
  if (changed) writeLocalPortalAccounts(next);
}

export function readLocalCreatedPosts(): CommunityPost[] {
  try {
    if (!fs.existsSync(POSTS_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(POSTS_PATH, "utf8"));
    return Array.isArray(parsed) ? (parsed as CommunityPost[]) : [];
  } catch {
    return [];
  }
}

export function appendLocalCreatedPost(post: CommunityPost): void {
  const current = readLocalCreatedPosts();
  current.unshift(post);
  try {
    fs.writeFileSync(POSTS_PATH, JSON.stringify(current.slice(0, 100), null, 2), "utf8");
  } catch {
    // ignore read-only errors
  }
}
