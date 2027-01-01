"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormField, fieldA11y } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { REFERRAL } from "@/lib/referral";

/** Top of Settings, for players who skipped the invite code at sign-up. Gone for good once one is used. */
export function InviteCodeCard() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [added, setAdded] = useState<number | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return setError("Enter an invite code.");
    setBusy(true);
    setError(undefined);
    try {
      const res = await fetch("/api/referral", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setError(data.error ?? "That didn't work. Try again.");
      setAdded(data.coins);
      router.refresh();
    } catch {
      setError("You seem to be offline. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="invite-code-heading" className="rounded-2xl border border-black/10 bg-white p-4">
      {added !== null ? (
        <p role="status" className="flex items-start gap-2 text-sm font-semibold text-black">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" /> {added} coins added to your wallet.
        </p>
      ) : (
        <form onSubmit={submit} noValidate>
          <h2 id="invite-code-heading" className="text-base font-bold text-black">Have an invite code?</h2>
          <p className="mt-0.5 mb-3 text-[13px] text-zinc-600">
            Enter a friend&apos;s code and get {REFERRAL.friendGets} coins. You can do this once.
          </p>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <FormField id="invite-code" label="Invite code" error={error}>
                <Input
                  {...fieldA11y("invite-code", undefined, error)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={20}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase());
                    setError(undefined);
                  }}
                  placeholder="PLAY-7K4QZ2"
                />
              </FormField>
            </div>
            <Button type="submit" variant="outline" className="mt-1 h-12 shrink-0" loading={busy}>
              Use code
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
