"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { clearExploreMemory } from "@/lib/explore-filters";
import { forgetMyChanges } from "@/lib/my-changes";
import { clearOfflinePages } from "@/lib/outbox";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Building2, Check, CheckCircle2, Eye, EyeOff, User } from "lucide-react";
import { OtpField } from "@/components/auth/otp-field";
import { Input } from "@/components/ui/input";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { MovingLabel } from "@/components/ui/moving-label";
import { ProgressButton, type ProgressState } from "@/components/ui/progress-button";
import { customerRegisterSchema, forgotPasswordSchema, ownerRegisterSchema } from "@/lib/validations";
import { REFERRAL } from "@/lib/referral";
import { SPORT_CHOICES, USERNAME_MAX, normalizeUsername, usernameProblem } from "@/lib/username";

type Field = "fullName" | "username" | "businessName" | "email" | "phone" | "password" | "confirmPassword" | "inviteCode";

type ContactField = "email" | "phone";
type ContactCheck = { state: "idle" | "checking" | "free" | "taken"; msg?: string; for?: string };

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
  // Invite links arrive with ?ref=CODE: the code is filled in, and can be changed or cleared.
  const refParam = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("ref"),
    () => null
  );
  const [seenRef, setSeenRef] = useState<string | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [values, setValues] = useState<Record<Field, string>>({
    fullName: "",
    username: "",
    businessName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    inviteCode: "",
  });
  if (refParam !== seenRef) {
    setSeenRef(refParam);
    if (refParam) setValues((v) => ({ ...v, inviteCode: refParam.toUpperCase().slice(0, 20) }));
  }
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [state, setState] = useState<ProgressState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Set once a code has been emailed.
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");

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
  // Live "does an account already use this?" check for email and mobile.
  const [contactCheck, setContactCheck] = useState<Record<ContactField, ContactCheck>>({
    email: { state: "idle" },
    phone: { state: "idle" },
  });
  const contactTimers = useRef<Partial<Record<ContactField, number>>>({});
  function checkContact(f: ContactField, raw: string) {
    window.clearTimeout(contactTimers.current[f]);
    const v = raw.trim().toLowerCase();
    const complete = f === "email" ? forgotPasswordSchema.safeParse({ email: v }).success : /^[6-9]\d{9}$/.test(v);
    // Every update names the value it is for, so a slow answer about older text is dropped.
    const update = (next: ContactCheck) =>
      setContactCheck((cur) => (cur[f].for === v ? { ...cur, [f]: { ...next, for: v } } : cur));
    setContactCheck((cur) => ({ ...cur, [f]: { state: complete ? "checking" : "idle", for: v } }));
    if (!complete) return;
    contactTimers.current[f] = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/auth/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ field: f, value: v }),
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        update(data.taken ? { state: "taken", msg: data.reason } : { state: "free" });
      } catch {
        // Can't check right now: sign-up checks again when the form is sent.
        update({ state: "idle" });
      }
    }, 400);
  }
  function toggleSport(sport: string) {
    setSports((cur) => (cur.includes(sport) ? cur.filter((s) => s !== sport) : [...cur, sport]));
  }

  const set = (f: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setValues((prev) => ({ ...prev, [f]: v }));
  };
  function onContactChange(f: ContactField, raw: string) {
    // Forgiving phone input: keep digits only, drop a leading +91 / 91.
    const v = f === "phone" ? raw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").slice(0, 10) : raw;
    setValues((prev) => ({ ...prev, [f]: v }));
    checkContact(f, v);
  }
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
  /** The "already used" message for a field, when its live check found an account. */
  const takenMsg = (f: Field) => {
    const check = f === "username" ? nameCheck : f === "email" || f === "phone" ? contactCheck[f] : undefined;
    return check?.state === "taken" ? check.msg : undefined;
  };
  const errorFor = (f: Field) => {
    const taken = takenMsg(f);
    if (taken) return taken;
    return touched[f] || submitted ? allErrors[f] : undefined;
  };
  /** Email and mobile errors: an existing account also gets a way to sign in. */
  const contactError = (f: ContactField) =>
    takenMsg(f) ? (
      <>
        {takenMsg(f)}{" "}
        <Link href="/login" className="font-bold underline underline-offset-2">
          Sign in instead
        </Link>
      </>
    ) : (
      errorFor(f)
    );
  const contactAside = (f: ContactField) =>
    contactCheck[f].state === "checking" ? <span className="text-xs text-zinc-600">Checking…</span> : null;
  // Green tick once a field you've left passes every check.
  const isValid = (f: Field) =>
    Boolean(touched[f] && (values as Record<string, string>)[f] && !allErrors[f]) &&
    (f !== "username" || nameCheck.state === "free") &&
    ((f !== "email" && f !== "phone") || (contactCheck[f].state !== "checking" && contactCheck[f].state !== "taken"));
  const sportsError = submitted ? (allErrors as Record<string, string | undefined>).favoriteSports : undefined;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (otpSent && otp.length !== 6) {
      setError("Enter the code");
      return;
    }
    await createAccount(otpSent ? otp : undefined);
  }

  async function createAccount(code?: string) {
    setSubmitted(true);
    setError(null);
    setSuccessMsg(null);
    if (!agreed) return;
    const isTaken = (f: string) => (f !== "username" || accountType === "CUSTOMER") && Boolean(takenMsg(f as Field));
    if (!parsed.success || ["username", "email", "phone"].some(isTaken)) {
      // Jump to the first field that needs fixing, in on-screen order.
      const order = ["fullName", "username", "favoriteSports", "businessName", "email", "phone", "password", "confirmPassword", "inviteCode"];
      const bad = order.find((f) => (allErrors as Record<string, string | undefined>)[f] || isTaken(f));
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
        if (data.field === "username") {
          setNameCheck({ state: "taken", msg: data.error, for: normalizeUsername(values.username) });
          document.getElementById("username")?.focus();
          return;
        }
        if (data.field === "email" || data.field === "phone") {
          const f: ContactField = data.field;
          setOtpSent(false);
          setContactCheck((cur) => ({ ...cur, [f]: { state: "taken", msg: data.error, for: values[f].trim().toLowerCase() } }));
          window.setTimeout(() => document.getElementById(f)?.focus(), 0);
          return;
        }
        if (data.field === "inviteCode") {
          setOtpSent(false);
          setInviteError(data.error);
          window.setTimeout(() => document.getElementById("inviteCode")?.focus(), 0);
          return;
        }
        setError(data.error ?? "Unable to create account.");
        return;
      }

      setState("success");
      // Signing in starts Explore fresh (no filters left from before).
      clearExploreMemory();
      forgetMyChanges();
      clearOfflinePages();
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
    <div className="w-full max-w-md text-black">
      <h1 className="text-2xl font-bold text-black">Join PlayPort</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Book sports and entertainment arenas, or list your facility.
      </p>

      <GlideTabs
        ariaLabel="Account type"
        compact
        className="mt-5"
        value={accountType}
        onChange={(v) => {
          setOtpSent(false);
          setAccountType(v);
          setError(null);
        }}
        items={[
          { key: "CUSTOMER", label: "Player", icon: User },
          { key: "OWNER", label: "Arena owner", icon: Building2 },
        ]}
      />

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {otpSent && (
          <OtpField
            email={values.email}
            value={otp}
            onChange={setOtp}
            busy={state !== "idle"}
            onComplete={(code) => void createAccount(code)}
            onResend={() => {
              setError(null);
              void createAccount();
            }}
            onBack={() => {
              setOtpSent(false);
              setError(null);
            }}
          />
        )}

        <div hidden={otpSent} className="space-y-4">
        <FormField id="fullName" label="Full name" error={errorFor("fullName")} valid={isValid("fullName")}>
          <Input
            {...fieldA11y("fullName", undefined, errorFor("fullName"))}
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
              error={errorFor("username")}
              valid={isValid("username")}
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
                <span className="float-reveal pointer-events-none absolute left-3.5 top-[1.4rem] text-base leading-6 font-semibold text-zinc-500" aria-hidden>
                  @
                </span>
                <Input
                  {...fieldA11y("username", undefined, errorFor("username"))}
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

            <fieldset id="sports" aria-describedby={sportsError ? "sports-error" : undefined}>
              <legend className="mb-2 text-sm font-semibold text-black">Sports you play</legend>
              <div className="flex flex-wrap gap-2">
                {SPORT_CHOICES.map((sport) => {
                  const on = sports.includes(sport);
                  return (
                    <button
                      key={sport}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSport(sport)}
                      className={`inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-colors cursor-pointer ${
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
          <FormField id="businessName" label="Business or facility name" error={errorFor("businessName")} valid={isValid("businessName")}>
            <Input
              {...fieldA11y("businessName", undefined, errorFor("businessName"))}
              autoComplete="organization"
              value={values.businessName}
              onChange={set("businessName")}
              onBlur={touch("businessName")}
              placeholder="Marina Kickoff Sports LLP"
            />
          </FormField>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="email" label="Email" error={contactError("email")} aside={contactAside("email")} valid={isValid("email")}>
            <Input
              {...fieldA11y("email", undefined, errorFor("email"))}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              value={values.email}
              onChange={(e) => onContactChange("email", e.target.value)}
              onBlur={touch("email")}
              placeholder="name@gmail.com"
            />
          </FormField>
          <FormField id="phone" label="Mobile number" error={contactError("phone")} aside={contactAside("phone")} valid={isValid("phone")}>
            <Input
              {...fieldA11y("phone", undefined, errorFor("phone"))}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={values.phone}
              onChange={(e) => onContactChange("phone", e.target.value)}
              onBlur={touch("phone")}
              placeholder=" "
            />
          </FormField>
        </div>

        <FormField id="password" label="Password" error={passwordError}>
          <div className="relative">
            <Input
              {...fieldA11y("password", undefined, passwordError)}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Your password"
              value={values.password}
              onChange={set("password")}
              onBlur={touch("password")}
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

        <FormField id="confirmPassword" label="Confirm password" error={errorFor("confirmPassword")} valid={isValid("confirmPassword")}>
          <Input
            {...fieldA11y("confirmPassword", undefined, errorFor("confirmPassword"))}
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Your password again"
            value={values.confirmPassword}
            onChange={set("confirmPassword")}
            onBlur={touch("confirmPassword")}
          />
        </FormField>

        {accountType === "CUSTOMER" && (
          <FormField
            id="inviteCode"
            label="Invite code (optional)"
            hint={`Get ${REFERRAL.friendGets} coins with a friend's code.`}
            error={inviteError ?? errorFor("inviteCode")}
          >
            <Input
              {...fieldA11y("inviteCode", "hint", inviteError ?? errorFor("inviteCode"))}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={20}
              value={values.inviteCode}
              onChange={(e) => {
                setInviteError(null);
                setValues((v) => ({ ...v, inviteCode: e.target.value.toUpperCase() }));
              }}
              onBlur={touch("inviteCode")}
              placeholder="PLAY-7K4QZ2"
            />
          </FormField>
        )}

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
            <Link href="/terms" target="_blank" rel="noopener" className="font-semibold text-brand underline underline-offset-2">Terms</Link> and{" "}
            <Link href="/privacy" target="_blank" rel="noopener" className="font-semibold text-brand underline underline-offset-2">Privacy Policy</Link>.
          </span>
        </label>

        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {error}
              {/already|exists|registered/i.test(error) && (
                <>
                  {" "}
                  <Link href="/login" className="font-bold underline underline-offset-2">
                    Sign in instead
                  </Link>
                </>
              )}
            </span>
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
            idleLabel={otpSent ? "Verify and create account" : <MovingLabel before="Create " extra="owner " after="account" show={accountType === "OWNER"} />}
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
