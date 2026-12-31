import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { codeEmail } from "@/lib/code-email";

/**
 * A 6-digit code emailed before sign-in or sign-up, so only the owner of the inbox gets in.
 * Server only. It's on when GMAIL_USER and GMAIL_APP_PASSWORD are set.
 */
const COOKIE = "pp_otp";
const MINUTES = 10;
const MAX_TRIES = 5;
const RESEND_MS = 30_000;

// Per server instance: slows down guessing and repeat sends.
const tries = new Map<string, number>();
const lastSent = new Map<string, number>();
const devKey = crypto.randomBytes(32).toString("hex");

const mailReady = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);
/** Local testing only: print the code in the terminal instead of emailing it. */
const logOnly = () => process.env.NODE_ENV !== "production" && process.env.OTP_LOG_CODES === "true";

export const otpEnabled = () => mailReady() || logOnly();

// Never derived from anything public, or a visitor could make their own "valid" code.
const key = () =>
  mailReady() ? `${process.env.ADMIN_SESSION_SECRET ?? ""}:${process.env.GMAIL_APP_PASSWORD}` : devKey;

const sign = (payload: string, code: string) =>
  crypto.createHmac("sha256", key()).update(`${payload}.${code}`).digest("base64url");

const fail = (error: string, status: number) =>
  NextResponse.json({ error, otpRequired: true }, { status });

async function send(email: string) {
  const wait = RESEND_MS - (Date.now() - (lastSent.get(email) ?? 0));
  if (wait > 0) return fail(`Wait ${Math.ceil(wait / 1000)} seconds, then send a new code.`, 429);

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  if (logOnly() && !mailReady()) {
    console.log(`[otp] ${email}: ${code}`);
  } else {
    try {
      const mailer = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
      });
      await mailer.sendMail({
        from: `PlayPort <${process.env.GMAIL_USER}>`,
        to: email,
        ...codeEmail(code, MINUTES),
        // Marks it as an automatic message, so out-of-office replies skip it.
        headers: { "Auto-Submitted": "auto-generated" },
      });
    } catch (error) {
      console.error("[otp] email failed", error);
      return fail("We couldn't email your code. Please try again in a minute.", 502);
    }
  }
  lastSent.set(email, Date.now());

  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + MINUTES * 60_000, id: crypto.randomUUID() })
  ).toString("base64url");
  const res = NextResponse.json({ ok: false, otpRequired: true });
  res.cookies.set(COOKIE, `${payload}.${sign(payload, code)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth",
    maxAge: MINUTES * 60,
  });
  return res;
}

/**
 * Call once the password or form is known to be good. Returns the response to send back
 * (code emailed, or code wrong), or null when the email is proven and you can carry on.
 */
export async function requireOtp(email: string, code: unknown): Promise<NextResponse | null> {
  if (!otpEnabled()) return null;
  if (typeof code !== "string" || !code) return send(email);

  const [payload, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  const expired = "That code has expired. Send a new one.";
  if (!payload || !signature) return fail(expired, 401);

  const expected = sign(payload, code);
  const matches =
    expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  let data: { email: string; exp: number; id: string };
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString());
  } catch {
    return fail(expired, 401);
  }
  const used = tries.get(data.id) ?? 0;
  if (data.email !== email || data.exp < Date.now() || used >= MAX_TRIES) return fail(expired, 401);
  if (!matches) {
    tries.set(data.id, used + 1);
    return fail("That code didn't match. Check the latest email.", 401);
  }
  tries.set(data.id, MAX_TRIES); // one use
  return null;
}
