"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    setError(null);
    if (!email.trim() || !password) return;
    setBusy(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    if (res?.ok) {
      router.replace("/admin/dashboard");
      router.refresh();
      return;
    }
    const data = await res?.json().catch(() => null);
    setBusy(false);
    setError(data?.error ?? "Couldn't sign in. Check your internet and try again.");
  }

  const emailError = tried && !email.trim() ? "Enter email" : undefined;
  const passwordError = tried && !password ? "Enter password" : undefined;

  return (
    <form onSubmit={signIn} noValidate className="mt-4 space-y-4">
      <FormField id="email" label="Email" error={emailError}>
        <Input {...fieldA11y("email", undefined, emailError)} type="email" inputMode="email" autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@gmail.com" />
      </FormField>
      <FormField id="password" label="Password" error={passwordError}>
        <div className="relative">
          <Input {...fieldA11y("password", undefined, passwordError)} type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" className="pr-12" />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-zinc-500 hover:text-black cursor-pointer">
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </FormField>
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}
      <Button type="submit" size="lg" loading={busy} className="w-full">
        Sign in
      </Button>
    </form>
  );
}
