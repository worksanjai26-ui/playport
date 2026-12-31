"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye, EyeOff, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordRules, passwordRules } from "@/components/auth/password-rules";
import { forgotPasswordSchema } from "@/lib/validations";

type Step = "email" | "code" | "done";
const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;

/** Fetched only when it is needed: the login page loads this page ahead, and shouldn't carry it. */
const loadClient = async () => (await import("@/lib/supabase/client")).createClient();

/**
 * Quick reset on one page: email → the 6-digit code from the email (phones
 * offer to fill it in) and a new password → signed in. The link in the same
 * email lands back here and skips the code.
 */
export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [fromLink, setFromLink] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  // Opened from the email's link: the session is already there, so go straight to the new password.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("via")) return;
    void loadClient()
      .then((supabase) => supabase?.auth.getSession())
      .then((res) => {
        if (!res?.data.session) return;
        setFromLink(true);
        setEmail(res.data.session.user.email ?? "");
        setStep("code");
      });
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendIn]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter the email you signed up with, like name@gmail.com.");
      return;
    }
    setLoading("Sending your code…");
    try {
      const supabase = await loadClient();
      if (!supabase) {
        setError("Password reset isn't available right now. Please try again in a little while.");
        return;
      }
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
        redirectTo: `${window.location.origin}/forgot-password?via=link`,
      });
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setCode("");
      setStep("code");
      setResendIn(RESEND_SECONDS);
      window.setTimeout(() => codeRef.current?.focus(), 50);
    } finally {
      setLoading(null);
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!fromLink && code.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code from the email.`);
      codeRef.current?.focus();
      return;
    }
    if (!passwordRules(password).every((r) => r.ok)) {
      setError("Pick a password with at least 8 characters, a letter and a number.");
      return;
    }
    setLoading(fromLink ? "Saving your new password…" : "Checking the code…");
    try {
      const supabase = await loadClient();
      if (!supabase) return;
      if (!fromLink) {
        const { error: otpError } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
        if (otpError) {
          setError("That code didn't match or has expired. Check the latest email, or send a new code.");
          return;
        }
      }
      setLoading("Saving your new password…");
      const { error: pwError } = await supabase.auth.updateUser({ password });
      if (pwError) {
        setError(pwError.message);
        return;
      }
      setStep("done");
      window.setTimeout(() => router.replace("/"), 1500);
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="w-full max-w-md text-black">
      <h1 className="text-2xl font-bold text-black">Reset password</h1>

      {step === "email" && (
        <>
          <p className="mt-1 text-sm text-zinc-600">We&apos;ll email you a 6-digit code. Enter it here to set a new password.</p>
          <form onSubmit={sendCode} noValidate className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-black">
              Email
              <Input
                className="mt-1"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com"
              />
            </label>
            <ErrorNote text={error} />
            <Button type="submit" variant="accent" className="w-full text-sm font-bold" loading={Boolean(loading)}>
              {loading ?? "Send reset code"}
            </Button>
          </form>
        </>
      )}

      {step === "code" && (
        <form onSubmit={savePassword} noValidate className="mt-3 space-y-4">
          {fromLink ? (
            <p className="text-sm text-zinc-600">You&apos;re verified from the email link. Pick your new password.</p>
          ) : (
            <>
              <p className="flex items-start gap-2 rounded-xl bg-brand-tint px-3 py-2.5 text-sm text-black">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
                <span>
                  Code sent to <strong className="break-all">{email}</strong>. Your phone may offer to fill it in.
                </span>
              </p>
              <div>
                <label htmlFor="reset-code" className="text-sm font-semibold text-black">
                  6-digit code
                </label>
                <input
                  id="reset-code"
                  ref={codeRef}
                  // Lets iOS and Android offer the code from the email or SMS.
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={CODE_LENGTH}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
                  placeholder="••••••"
                  className="mt-1 h-14 w-full rounded-2xl border border-black/15 bg-white text-center text-2xl font-bold tracking-[0.5em] text-black outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                />
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("email");
                      setError(null);
                    }}
                    className="font-semibold text-zinc-600 underline-offset-2 hover:underline cursor-pointer"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={resendIn > 0 || Boolean(loading)}
                    onClick={() => void sendCode()}
                    className="font-bold text-brand disabled:text-zinc-500 cursor-pointer disabled:cursor-default"
                  >
                    {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="new-password" className="text-sm font-semibold text-black">
              New password
            </label>
            <div className="mt-1">
              <PasswordRules password={password} id="new-password-hint" />
            </div>
            <div className="relative">
              <Input
                id="new-password"
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                aria-describedby="new-password-hint"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-zinc-600 cursor-pointer"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <ErrorNote text={error} />
          <Button type="submit" variant="accent" className="w-full text-sm font-bold" loading={Boolean(loading)}>
            {loading ?? "Save new password and sign in"}
          </Button>
        </form>
      )}

      {step === "done" && (
        <div className="mt-4 rounded-2xl bg-emerald-50 p-4 text-center" role="status">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden>
              <path className="check-path" d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <p className="mt-2 text-sm font-bold text-black">Password changed</p>
          <p className="text-xs text-zinc-600">You&apos;re signed in. Taking you home…</p>
        </div>
      )}

      <div className="mt-5 text-center text-xs">
        <Link href="/login" className="inline-flex items-center gap-1 font-bold text-black hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
        </Link>
      </div>
    </div>
  );
}

function ErrorNote({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{text}</span>
    </p>
  );
}
