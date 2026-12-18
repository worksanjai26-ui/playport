"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { ProgressButton, type ProgressState } from "@/components/ui/progress-button";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validations";
import { AUTH_NOT_CONFIGURED, friendlyAuthError } from "@/lib/auth-errors";

type Field = "email" | "password";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [state, setState] = useState<ProgressState>("idle");
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validate live once a field has been left (or the form was submitted), not while first typing.
  const parsed = loginSchema.safeParse({ email, password });
  const allErrors = parsed.success
    ? {}
    : Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0]])
      );
  const errorFor = (f: Field) => (touched[f] || submitted ? (allErrors as Record<string, string | undefined>)[f] : undefined);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);
    if (!parsed.success) return;

    const supabase = createClient();
    if (!supabase) {
      setError(AUTH_NOT_CONFIGURED);
      return;
    }

    setState("loading");
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (authError) {
      setState("idle");
      setError(friendlyAuthError(authError.message));
      return;
    }

    setState("success");
    setTimeout(() => {
      // Return to the page that sent them here (internal paths only).
      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    }, 600);
  }

  const hints = {
    email: "The email you signed up with, like name@gmail.com",
    password: "At least 8 characters",
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-white p-7 text-black shadow-2xl">
      <h1 className="text-2xl font-bold text-black">Sign in</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Access your PlayPort customer, owner or admin account.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <FormField id="email" label="Email" hint={hints.email} error={errorFor("email")}>
          <Input
            {...fieldA11y("email", hints.email, errorFor("email"))}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, email: true }))}
            placeholder="name@gmail.com"
          />
        </FormField>

        <FormField
          id="password"
          label="Password"
          hint={hints.password}
          error={errorFor("password")}
          aside={
            <Link href="/forgot-password" className="text-xs font-semibold text-black underline-offset-2 hover:underline">
              Forgot password?
            </Link>
          }
        >
          <div className="relative">
            <Input
              {...fieldA11y("password", hints.password, errorFor("password"))}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-600 hover:text-black cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <ProgressButton
          state={state}
          idleLabel="Sign in"
          loadingLabel="Signing you in…"
          successLabel="Signed in"
        />
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        New to PlayPort?{" "}
        <Link href="/register" className="font-semibold text-black underline-offset-2 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
