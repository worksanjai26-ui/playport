"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Building2, Eye, EyeOff, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { ProgressButton, type ProgressState } from "@/components/ui/progress-button";
import { loginSchema } from "@/lib/validations";

type Field = "email" | "password";
type LoginPortal = "USER" | "OWNER";

export default function LoginPage() {
  const router = useRouter();
  const [portal, setPortal] = useState<LoginPortal>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next") ?? "";
      const portalParam = params.get("portal") ?? "";
      if (portalParam === "owner" || nextParam.startsWith("/owner")) {
        return "OWNER";
      }
    }
    return "USER";
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [state, setState] = useState<ProgressState>("idle");
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = loginSchema.safeParse({ email, password });
  const allErrors = parsed.success
    ? {}
    : Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0]])
      );
  const errorFor = (f: Field) =>
    touched[f] || submitted ? (allErrors as Record<string, string | undefined>)[f] : undefined;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);
    if (!parsed.success) return;

    setState("loading");
    try {
      const res = await fetch("/api/auth/portal-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: parsed.data.email,
          password: parsed.data.password,
          portal,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setState("idle");
        setError(data.error ?? "Unable to sign in. Check your credentials.");
        return;
      }

      setState("success");
      setTimeout(() => {
        const nextParam = new URLSearchParams(window.location.search).get("next");
        const safeNext =
          portal === "USER" &&
          nextParam &&
          nextParam.startsWith("/") &&
          !nextParam.startsWith("//") &&
          !nextParam.startsWith("/admin")
            ? nextParam
            : data.redirectTo ?? "/";

        router.push(safeNext);
        router.refresh();
      }, 450);
    } catch {
      setState("idle");
      setError("Network error while signing in. Please try again.");
    }
  }

  const hints = {
    email:
      portal === "OWNER"
        ? "Arena owner email address"
        : "The email you signed up with, like name@gmail.com",
    password: "At least 8 characters",
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-white p-6 sm:p-7 text-black shadow-2xl">
      <h1 className="text-2xl font-bold text-black">Sign in</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Choose your account portal to continue.
      </p>

      {/* Only two public portals: User & Arena Owner */}
      <div
        role="tablist"
        aria-label="Account type"
        className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={portal === "USER"}
          onClick={() => {
            setPortal("USER");
            setError(null);
          }}
          className={`flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            portal === "USER"
              ? "bg-[#09090B] text-white shadow-xs"
              : "text-zinc-600 hover:text-black"
          }`}
        >
          <User className={`h-4 w-4 ${portal === "USER" ? "text-brand" : ""}`} />
          <span>User</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={portal === "OWNER"}
          onClick={() => {
            setPortal("OWNER");
            setError(null);
          }}
          className={`flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            portal === "OWNER"
              ? "bg-[#09090B] text-white shadow-xs"
              : "text-zinc-600 hover:text-black"
          }`}
        >
          <Building2 className={`h-4 w-4 ${portal === "OWNER" ? "text-brand" : ""}`} />
          <span>Arena Owner</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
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
            placeholder={portal === "OWNER" ? "owner@arena.com" : "name@gmail.com"}
          />
        </FormField>

        <FormField
          id="password"
          label="Password"
          hint={hints.password}
          error={errorFor("password")}
          aside={
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-black underline-offset-2 hover:underline"
            >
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
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <ProgressButton
          state={state}
          idleLabel={portal === "OWNER" ? "Sign in as Arena Owner" : "Sign in"}
          loadingLabel="Signing you in…"
          successLabel="Signed in"
        />
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        New to PlayPort?{" "}
        <Link
          href={portal === "OWNER" ? "/register?role=owner" : "/register"}
          className="font-semibold text-black underline-offset-2 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
