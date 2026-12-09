"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, User, Building2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { customerRegisterSchema, ownerRegisterSchema } from "@/lib/validations";

export default function RegisterPage() {
  const [accountType, setAccountType] = useState<"CUSTOMER" | "OWNER">("CUSTOMER");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSuccessMsg(null);

    const parsed =
      accountType === "CUSTOMER"
        ? customerRegisterSchema.safeParse({
            fullName,
            email,
            phone,
            password,
            confirmPassword,
          })
        : ownerRegisterSchema.safeParse({
            fullName,
            email,
            phone,
            businessName,
            password,
            confirmPassword,
          });

    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setFieldErrors(
        Object.fromEntries(
          Object.entries(flat).map(([k, v]) => [k, v?.[0]])
        )
      );
      setError(parsed.error.issues[0]?.message ?? "Please check your registration details");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase Auth is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      return;
    }

    setLoading(true);
    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.fullName,
            phone: parsed.data.phone,
            requested_role: accountType,
            business_name: accountType === "OWNER" ? businessName.trim() : undefined,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      setSuccessMsg(
        "Registration submitted! Please check your email inbox to verify your account before signing in."
      );
    } finally {
      setLoading(false);
    }
  }

  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;

  return (
    <div className="w-full max-w-lg rounded-3xl border border-zinc-800 bg-white p-7 text-[#09090B] shadow-2xl">
      <h1 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B]">
        Join PlayPort
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Book sports &amp; entertainment arenas or list your facility. Admin accounts are
        provisioned internally only.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-zinc-100 p-1">
        <button
          type="button"
          onClick={() => {
            setAccountType("CUSTOMER");
            setFieldErrors({});
            setError(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            accountType === "CUSTOMER"
              ? "bg-[#09090B] text-white shadow-xs"
              : "text-zinc-600 hover:text-[#09090B]"
          }`}
        >
          <User className="h-4 w-4 text-[#FF5500]" />
          Customer
        </button>
        <button
          type="button"
          onClick={() => {
            setAccountType("OWNER");
            setFieldErrors({});
            setError(null);
          }}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            accountType === "OWNER"
              ? "bg-[#09090B] text-white shadow-xs"
              : "text-zinc-600 hover:text-[#09090B]"
          }`}
        >
          <Building2 className="h-4 w-4 text-[#FF5500]" />
          Arena Owner
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
            Full Name
          </label>
          <Input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Raghavendra Kumar"
          />
          {fieldErrors.fullName && (
            <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.fullName}</p>
          )}
        </div>

        {accountType === "OWNER" && (
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
              Business / Facility Name
            </label>
            <Input
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Marina Kickoff Sports LLP"
            />
            {fieldErrors.businessName && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.businessName}</p>
            )}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
              Email
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.email}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
              Mobile (10 digits)
            </label>
            <Input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9840111223"
            />
            {fieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.phone}</p>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
              Password
            </label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars + number"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-rose-600">{fieldErrors.password}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-zinc-700">
              Confirm Password
            </label>
            <Input
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
            />
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-600 grid grid-cols-2 gap-1.5">
          <p className="flex items-center gap-1.5">
            <CheckCircle2 className={`h-3.5 w-3.5 ${hasMinLen ? "text-emerald-600" : "text-zinc-300"}`} />
            8+ characters
          </p>
          <p className="flex items-center gap-1.5">
            <CheckCircle2 className={`h-3.5 w-3.5 ${hasLetter ? "text-emerald-600" : "text-zinc-300"}`} />
            Contains a letter
          </p>
          <p className="flex items-center gap-1.5">
            <CheckCircle2 className={`h-3.5 w-3.5 ${hasNumber ? "text-emerald-600" : "text-zinc-300"}`} />
            Contains a number
          </p>
          <p className="flex items-center gap-1.5">
            <CheckCircle2 className={`h-3.5 w-3.5 ${passwordsMatch ? "text-emerald-600" : "text-zinc-300"}`} />
            Passwords match
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="accent"
          size="lg"
          className="w-full text-sm font-bold"
          disabled={loading}
        >
          {loading
            ? "Creating account..."
            : accountType === "OWNER"
            ? "Register as Arena Owner"
            : "Create Customer Account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-zinc-500">
        Already registered?{" "}
        <Link href="/login" className="font-bold text-[#FF5500] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
