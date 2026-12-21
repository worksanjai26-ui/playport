"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Building2, Check, CheckCircle2, Circle, Eye, EyeOff, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { ProgressButton, type ProgressState } from "@/components/ui/progress-button";
import { customerRegisterSchema, ownerRegisterSchema } from "@/lib/validations";
import { SPORT_CHOICES, USERNAME_MAX, normalizeUsername, usernameProblem } from "@/lib/username";

type Field = "fullName" | "username" | "businessName" | "email" | "phone" | "password" | "confirmPassword";

const HINTS: Record<Field, string> = {
  fullName: "Your first and last name",
  username: "Your unique name on PlayPort. Letters, numbers, . and _",
  businessName: "As it should appear to players",
  email: "We'll send a verification link here",
  phone: "10 digits, starts with 6–9. No +91 or spaces.",
  password: "",
  confirmPassword: "Type the same password again",
};

const noopSubscribe = () => () => {};

export default function RegisterPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"CUSTOMER" | "OWNER">("CUSTOMER");
  // "List your venue" links arrive with ?role=owner: start on the venue-owner form.
  const roleParam = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("role"),
    () => null
  );
  const [seenRole, setSeenRole] = useState<string | null>(null);
  if (roleParam !== seenRole) {
    setSeenRole(roleParam);
    if (roleParam === "owner") setAccountType("OWNER");
  }
  const [values, setValues] = useState<Record<Field, string>>({
    fullName: "",
    username: "",
    businessName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [state, setState] = useState<ProgressState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [sports, setSports] = useState<string[]>([]);
  // Live "is this username free?" check, a moment after typing stops.
  const [nameCheck, setNameCheck] = useState<{ state: "idle" | "checking" | "free" | "taken"; msg?: string; for?: string }>({ state: "idle" });
  const checkTimer = useRef<number | null>(null);
  function onUsernameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/\s+/g, "").slice(0, USERNAME_MAX + 1);
    setValues((prev) => ({ ...prev, username: raw }));
    if (checkTimer.current) window.clearTimeout(checkTimer.current);
    const u = normalizeUsername(raw);
    if (usernameProblem(u)) {
      setNameCheck({ state: "idle" });
      return;
    }
    setNameCheck({ state: "checking", for: u });
    checkTimer.current = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/auth/username?u=${encodeURIComponent(u)}`);
        const data = await res.json();
        setNameCheck((cur) =>
          cur.for !== u ? cur : data.available ? { state: "free", for: u } : { state: "taken", msg: data.reason, for: u }
        );
      } catch {
        setNameCheck({ state: "idle" });
      }
    }, 400);
  }
  function toggleSport(sport: string) {
    setSports((cur) => (cur.includes(sport) ? cur.filter((s) => s !== sport) : [...cur, sport]));
  }

  const set = (f: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    // Forgiving phone input: keep digits only, drop a leading +91 / 91.
    const v = f === "phone" ? e.target.value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").slice(0, 10) : e.target.value;
    setValues((prev) => ({ ...prev, [f]: v }));
  };
  const touch = (f: Field) => () => setTouched((t) => ({ ...t, [f]: true }));

  const schema = accountType === "CUSTOMER" ? customerRegisterSchema : ownerRegisterSchema;
  const parsed = schema.safeParse(
    accountType === "CUSTOMER" ? { ...values, favoriteSports: sports } : values
  );
  const allErrors: Partial<Record<Field, string>> = parsed.success
    ? {}
    : Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0]])
      );
  const errorFor = (f: Field) => {
    if (f === "username" && nameCheck.state === "taken") return nameCheck.msg;
    return touched[f] || submitted ? allErrors[f] : undefined;
  };
  const sportsError = submitted ? (allErrors as Record<string, string | undefined>).favoriteSports : undefined;

  const pw = values.password;
  const rules = [
    { ok: pw.length >= 8, label: "At least 8 characters" },
    { ok: /[A-Za-z]/.test(pw), label: "At least one letter" },
    { ok: /\d/.test(pw), label: "At least one number" },
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(null);
    setSuccessMsg(null);
    if (!agreed) return;
    if (!parsed.success || (accountType === "CUSTOMER" && nameCheck.state === "taken")) {
      // Jump to the first field that needs fixing, in on-screen order.
      const order = ["fullName", "username", "favoriteSports", "businessName", "email", "phone", "password", "confirmPassword"];
      const bad = order.find((f) => (allErrors as Record<string, string | undefined>)[f] || (f === "username" && nameCheck.state === "taken"));
      (bad === "favoriteSports"
        ? document.querySelector<HTMLElement>("#sports button")
        : bad
          ? document.getElementById(bad)
          : null
      )?.focus();
      return;
    }

    setState("loading");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          accountType,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setState("idle");
        if (data.field === "username") {
          setNameCheck({ state: "taken", msg: data.error, for: normalizeUsername(values.username) });
          document.getElementById("username")?.focus();
          return;
        }
        setError(data.error ?? "Unable to create account.");
        return;
      }

      setState("success");
      if (!data.requiresVerification) {
        setTimeout(() => {
          const next = new URLSearchParams(window.location.search).get("next");
          const target =
            accountType === "OWNER"
              ? data.redirectTo ?? "/owner/dashboard"
              : next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/admin")
                ? next
                : data.redirectTo ?? "/";
          router.push(target);
          router.refresh();
        }, 550);
      } else {
        setSuccessMsg(
          `Almost done! We sent a link to ${parsed.data.email}. Open it to verify your account, then sign in.`
        );
      }
    } catch {
      setState("idle");
      setError("Network error while creating your account. Please try again.");
    }
  }

  const passwordError = errorFor("password");

  return (
    <div className="w-full max-w-lg rounded-3xl border border-zinc-800 bg-white p-7 text-black shadow-2xl">
      <h1 className="text-2xl font-bold text-black">Join PlayPort</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Book sports and entertainment arenas, or list your facility.
      </p>

      <GlideTabs
        ariaLabel="Account type"
        className="mt-5"
        value={accountType}
        onChange={(v) => {
          setAccountType(v);
          setError(null);
        }}
        items={[
          { key: "CUSTOMER", label: "Player", icon: User },
          { key: "OWNER", label: "Arena owner", icon: Building2 },
        ]}
      />

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <FormField id="fullName" label="Full name" hint={HINTS.fullName} error={errorFor("fullName")}>
          <Input
            {...fieldA11y("fullName", HINTS.fullName, errorFor("fullName"))}
            autoComplete="name"
            value={values.fullName}
            onChange={set("fullName")}
            onBlur={touch("fullName")}
            placeholder="Joseph Vijay"
          />
        </FormField>

        {accountType === "CUSTOMER" && (
          <>
            <FormField
              id="username"
              label="Username"
              hint={HINTS.username}
              error={errorFor("username")}
              aside={
                nameCheck.state === "checking" ? (
                  <span className="text-xs text-zinc-600">Checking…</span>
                ) : nameCheck.state === "free" && !errorFor("username") ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <Check className="h-3.5 w-3.5" /> Available
                  </span>
                ) : null
              }
            >
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-zinc-500" aria-hidden>
                  @
                </span>
                <Input
                  {...fieldA11y("username", HINTS.username, errorFor("username"))}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="text"
                  value={values.username}
                  onChange={onUsernameChange}
                  onBlur={touch("username")}
                  placeholder="joseph.vijay"
                  className="pl-8 lowercase"
                />
              </div>
            </FormField>

            <fieldset id="sports" aria-describedby={sportsError ? "sports-error" : "sports-hint"}>
              <legend className="text-sm font-semibold text-black">Sports you play</legend>
              <p id="sports-hint" className="mt-1 mb-2 text-xs text-zinc-600">
                Pick one or more. We&apos;ll show you arenas and players for these.
              </p>
              <div className="flex flex-wrap gap-2">
                {SPORT_CHOICES.map((sport) => {
                  const on = sports.includes(sport);
                  return (
                    <button
                      key={sport}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSport(sport)}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
                        on ? "border-brand bg-brand text-white" : "border-black/15 bg-white text-black hover:border-black/40"
                      }`}
                    >
                      {on && <Check className="h-3.5 w-3.5" />}
                      {sport}
                    </button>
                  );
                })}
              </div>
              {sportsError && (
                <p id="sports-error" role="alert" className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-700">
                  <AlertCircle className="h-3.5 w-3.5" /> {sportsError}
                </p>
              )}
            </fieldset>
          </>
        )}

        {accountType === "OWNER" && (
          <FormField id="businessName" label="Business or facility name" hint={HINTS.businessName} error={errorFor("businessName")}>
            <Input
              {...fieldA11y("businessName", HINTS.businessName, errorFor("businessName"))}
              autoComplete="organization"
              value={values.businessName}
              onChange={set("businessName")}
              onBlur={touch("businessName")}
              placeholder="Marina Kickoff Sports LLP"
            />
          </FormField>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="email" label="Email" hint={HINTS.email} error={errorFor("email")}>
            <Input
              {...fieldA11y("email", HINTS.email, errorFor("email"))}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              value={values.email}
              onChange={set("email")}
              onBlur={touch("email")}
              placeholder="name@gmail.com"
            />
          </FormField>
          <FormField id="phone" label="Mobile number" hint={HINTS.phone} error={errorFor("phone")}>
            <Input
              {...fieldA11y("phone", HINTS.phone, errorFor("phone"))}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={values.phone}
              onChange={set("phone")}
              onBlur={touch("phone")}
              placeholder="98401 11223"
            />
          </FormField>
        </div>

        {/* Password rules are shown before typing and tick off live */}
        <FormField id="password" label="Password" error={passwordError}>
          <ul id="password-hint" className="mb-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Password rules">
            {rules.map((r) => (
              <li key={r.label} className={`flex items-center gap-1 ${r.ok ? "text-emerald-700" : "text-zinc-600"}`}>
                {r.ok ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3" />}
                {r.label}
                <span className="sr-only">{r.ok ? "(done)" : "(not yet)"}</span>
              </li>
            ))}
          </ul>
          <div className="relative">
            <Input
              id="password"
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={`password-hint${passwordError ? " password-error" : ""}`}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={values.password}
              onChange={set("password")}
              onBlur={touch("password")}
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

        <FormField id="confirmPassword" label="Confirm password" hint={HINTS.confirmPassword} error={errorFor("confirmPassword")}>
          <Input
            {...fieldA11y("confirmPassword", HINTS.confirmPassword, errorFor("confirmPassword"))}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={values.confirmPassword}
            onChange={set("confirmPassword")}
            onBlur={touch("confirmPassword")}
          />
        </FormField>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/10 p-3 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            aria-describedby="terms-note"
            className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
          />
          <span>
            I agree to PlayPort&apos;s{" "}
            <Link href="/terms" className="font-semibold text-black underline underline-offset-2">Terms</Link> and{" "}
            <Link href="/privacy" className="font-semibold text-black underline underline-offset-2">Privacy Policy</Link>.
          </span>
        </label>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{successMsg}</span>
          </div>
        )}

        <div>
          <ProgressButton
            state={state}
            disabled={!agreed}
            idleLabel={accountType === "OWNER" ? "Create owner account" : "Create account"}
            loadingLabel="Creating your account…"
            successLabel="Account created"
          />
          {/* Explains why the button is disabled, instead of leaving it greyed out silently */}
          {!agreed && state === "idle" && (
            <p id="terms-note" className="mt-2 text-center text-xs text-zinc-600">
              Tick “I agree” above to create your account.
            </p>
          )}
        </div>
      </form>

      <p className="mt-5 text-center text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-black underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
