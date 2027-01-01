"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { clearExploreMemory } from "@/lib/explore-filters";
import { forgetMyChanges } from "@/lib/my-changes";
import { clearOfflinePages } from "@/lib/outbox";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Building2, Eye, EyeOff, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { MovingLabel } from "@/components/ui/moving-label";
import { ProgressButton, type ProgressState } from "@/components/ui/progress-button";
import { OtpField } from "@/components/auth/otp-field";

type Field = "email" | "password";
type LoginPortal = "USER" | "OWNER";

const loadSchema = async () => (await import("@/lib/validations")).loginSchema;
type LoginSchema = Awaited<ReturnType<typeof loadSchema>>;

const noSubscribe = () => () => {};

function portalFromLink(): LoginPortal {
  const params = new URLSearchParams(window.location.search);
  return params.get("portal") === "owner" || (params.get("next") ?? "").startsWith("/owner") ? "OWNER" : "USER";
}

export default function LoginPage() {
  const router = useRouter();
  // Read after the page is live: the server doesn't see the link's ?portal=, and guessing left the tabs stuck.
  const linkPortal = useSyncExternalStore<LoginPortal>(noSubscribe, portalFromLink, () => "USER");
  const [picked, setPortal] = useState<LoginPortal | null>(null);
  const portal = picked ?? linkPortal;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [state, setState] = useState<ProgressState>("idle");
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Set once a code has been emailed.
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

  // The form checker is fetched once the page is showing, so the page itself opens faster.
  const [schema, setSchema] = useState<LoginSchema | null>(null);
  useEffect(() => {
    loadSchema().then((rules) => setSchema(() => rules), () => {});
  }, []);
  const checked = schema?.safeParse({ email, password });
  const allErrors = !checked || checked.success
    ? {}
    : Object.fromEntries(
        Object.entries(checked.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0]])
      );
  const errorFor = (f: Field) =>
    touched[f] || submitted ? (allErrors as Record<string, string | undefined>)[f] : undefined;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (otpSent && otp.length !== 6) {
      setError("Enter the code");
      return;
    }
    await signIn(otpSent ? otp : undefined);
  }

  async function signIn(code?: string) {
    setSubmitted(true);
    setError(null);
    const rules = schema ?? (await loadSchema().catch(() => null));
    if (!rules) {
      setError("PlayPort couldn't load because the connection dropped. Check your internet and try again.");
      return;
    }
    const parsed = rules.safeParse({ email, password });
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
          otp: code,
        }),
      });
      const data = await res.json();

      if (data.otpRequired) {
        setState("idle");
        setOtpSent(true);
        if (!res.ok) setError(data.error);
        else setOtp("");
        return;
      }

      if (!res.ok) {
        setState("idle");
        setError(data.error ?? "Unable to sign in. Check your credentials.");
        return;
      }

      setState("success");
      // Signing in starts Explore fresh (no filters left from before).
      clearExploreMemory();
      forgetMyChanges();
      clearOfflinePages();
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

  return (
    <div className="w-full max-w-md text-black">
      <h1 className="text-2xl font-bold text-black">Sign in</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Sign in as a player or an arena owner.
      </p>

      {/* Only two public portals: User & Arena Owner */}
      <GlideTabs
        ariaLabel="Account type"
        compact
        className="mt-5"
        value={portal}
        onChange={(v) => {
          setPortal(v);
          setOtpSent(false);
          setError(null);
        }}
        items={[
          { key: "USER", label: "Player", icon: User },
          { key: "OWNER", label: "Arena owner", icon: Building2 },
        ]}
      />

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {otpSent && (
          <OtpField
            email={email}
            value={otp}
            onChange={setOtp}
            busy={state !== "idle"}
            onComplete={(code) => void signIn(code)}
            onResend={() => {
              setError(null);
              void signIn();
            }}
            onBack={() => {
              setOtpSent(false);
              setError(null);
            }}
          />
        )}

        <div hidden={otpSent} className="space-y-4">
        <FormField id="email" label="Email" error={errorFor("email")} valid={Boolean(touched.email && email && !errorFor("email"))}>
          <Input
            {...fieldA11y("email", undefined, errorFor("email"))}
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
          error={errorFor("password")}
          aside={
            <Link
              href="/forgot-password"
              className="-my-3 inline-flex min-h-11 items-center text-xs font-semibold text-black underline-offset-2 hover:underline"
            >
              Forgot password?
            </Link>
          }
        >
          <div className="relative">
            <Input
              {...fieldA11y("password", undefined, errorFor("password"))}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-zinc-600 hover:text-black cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {error}{" "}
              {!otpSent && (
                <Link href="/forgot-password" className="font-bold underline underline-offset-2">
                  Reset your password
                </Link>
              )}
            </span>
          </div>
        )}

        <ProgressButton
          state={state}
          idleLabel={otpSent ? "Verify and sign in" : <MovingLabel before="Sign in" extra=" as arena owner" show={portal === "OWNER"} />}
          loadingLabel="Signing you in…"
          successLabel="Signed in"
        />
      </form>

      <p className="mt-5 text-center text-sm text-zinc-600">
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
