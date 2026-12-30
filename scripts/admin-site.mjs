// The Admin Console on its own Vercel link (project "playport-admin").
//   node scripts/admin-site.mjs setup <email>    Set the admin password and database keys, then publish.
//   node scripts/admin-site.mjs deploy   Publish the current code.
// What you type is hidden and goes straight to Vercel. The password itself is never saved anywhere, only a hash of it.
import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PROJECT = "playport-admin";
const TEAM = "explore10";
const DATABASE = "https://dlsdnngforotzzwjkecs.supabase.co";
const root = path.resolve(import.meta.dirname, "..");
const win = process.platform === "win32";

function vercel(args, cwd, input) {
  const r = spawnSync("vercel", [...args, "--scope", TEAM], { cwd, input, shell: win, encoding: "utf8", stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"] });
  if (r.status !== 0) throw new Error(`vercel ${args[0]} ${args[1] ?? ""} failed:\n${r.stderr || r.stdout}\nTo see why: vercel inspect <the link above> --logs`);
  return r.stdout.trim();
}

/** A clean copy of the code: no private notes, no local data, no keys. */
function copyCode() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "playport-admin-"));
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  for (const f of files) {
    if (/^(docs|\.claude|\.git)(\/|$)/.test(f) || (/(^|\/)\.env/.test(f) && !f.endsWith(".env.example")) || !fs.existsSync(path.join(root, f))) continue;
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.copyFileSync(path.join(root, f), path.join(dir, f));
  }
  return dir;
}

function hidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    let value = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\u0003") process.exit(1);
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          return resolve(value.trim());
        }
        if (ch === "\u007f" || ch === "\b") {
          if (value) stdout.write("\b \b");
          value = value.slice(0, -1);
        } else if (ch >= " ") {
          value += ch;
          stdout.write("*");
        }
      }
    };
    stdin.on("data", onData);
  });
}

async function ask(question, ok, problem) {
  for (;;) {
    const value = await hidden(question);
    if (ok(value)) return value;
    console.log(`  ${problem}`);
  }
}

const command = process.argv[2];
if (command !== "setup" && command !== "deploy") {
  console.log("Use: node scripts/admin-site.mjs setup | deploy");
  process.exit(1);
}

const EMAIL = (process.argv[3] ?? "").trim().toLowerCase();
if (command === "setup" && !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(EMAIL)) {
  console.log("Add the admin email: node scripts/admin-site.mjs setup name@gmail.com");
  process.exit(1);
}

const env = {};
if (command === "setup") {
  if (!process.stdin.isTTY) throw new Error("Run this in a terminal window.");
  console.log(`Setting up the admin login for ${EMAIL}. What you type shows as stars.\n`);
  const password = await ask("New admin password: ", (v) => v.length >= 12, "Use at least 12 characters.");
  await ask("Type it again: ", (v) => v === password, "That's different. Try again.");
  console.log("\nIn Supabase: Project Settings > API Keys. Copy each key and paste it here.");
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY = await ask("Public key (anon or sb_publishable_): ", (v) => /^(eyJ|sb_publishable_)\S{15,}$/.test(v), "It starts with eyJ or sb_publishable_.");
  env.SUPABASE_SERVICE_ROLE_KEY = await ask(
    "Secret key (service_role or sb_secret_): ",
    (v) => /^(eyJ|sb_secret_)\S{15,}$/.test(v) && v !== env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    "It starts with eyJ or sb_secret_, and isn't the public key."
  );
  const works = await fetch(`${DATABASE}/rest/v1/audit_logs?select=id&limit=1`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, ...(env.SUPABASE_SERVICE_ROLE_KEY.startsWith("eyJ") && { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` }) },
  }).catch(() => null);
  if (!works?.ok) throw new Error("The database didn't accept the secret key. Nothing was changed. Check it and run this again.");
  const salt = crypto.randomBytes(16).toString("hex");
  env.ADMIN_LOCAL_PASSWORD_HASH = `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
  // A new secret signs out anyone who is signed in now.
  env.ADMIN_SESSION_SECRET = crypto.randomBytes(48).toString("base64url");
  env.ADMIN_ALLOWLIST_EMAILS = EMAIL;
  env.ADMIN_SITE = "1";
  env.NEXT_PUBLIC_SUPABASE_URL = DATABASE;
}

const dir = copyCode();
try {
  vercel(["link", "--yes", "--project", PROJECT], dir);
  for (const [name, value] of Object.entries(env)) {
    const secret = !name.startsWith("NEXT_PUBLIC_") && name !== "ADMIN_SITE";
    vercel(["env", "add", name, "-e", "production", "--force", "--yes", secret ? "--sensitive" : "--no-sensitive"], dir, value);
    console.log(`Saved ${name}`);
  }
  console.log("Publishing. This takes a few minutes.");
  vercel(["deploy", "--prod", "--yes"], dir);
  console.log(`Done: https://${PROJECT}.vercel.app`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  } catch {
    console.log(`Couldn't delete the temporary copy: ${dir}`);
  }
}
