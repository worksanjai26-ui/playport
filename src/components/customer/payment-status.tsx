"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check, CreditCard, Landmark, Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PayMethod } from "@/lib/booking-draft";

export const PAY_METHODS: { id: PayMethod; label: string; hint: string; icon: typeof Smartphone }[] = [
  { id: "upi", label: "UPI", hint: "GPay, PhonePe, Paytm", icon: Smartphone },
  { id: "card", label: "Card", hint: "Debit or credit", icon: CreditCard },
  { id: "netbanking", label: "Net banking", hint: "All major banks", icon: Landmark },
];

const methodName = (m: PayMethod) => PAY_METHODS.find((p) => p.id === m)?.label ?? "UPI";

export function PayMethodPicker({ value, onChange }: { value: PayMethod; onChange: (m: PayMethod) => void }) {
  return (
    <div>
      <p id="bw-pay" className="mb-1.5 text-xs font-bold uppercase tracking-wider text-zinc-600">
        Pay with
      </p>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-labelledby="bw-pay">
        {PAY_METHODS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={value === m.id}
            onClick={() => onChange(m.id)}
            className={`flex flex-col items-center gap-0.5 rounded-xl border px-2 py-2.5 text-center transition-colors cursor-pointer ${
              value === m.id ? "border-brand bg-brand-tint" : "border-black/10 bg-white"
            }`}
          >
            <m.icon className={`h-4 w-4 ${value === m.id ? "text-brand" : "text-zinc-600"}`} />
            <span className="text-xs font-bold text-black">{m.label}</span>
            <span className="text-[10px] leading-tight text-zinc-500">{m.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Seconds since this mounted, for "this is taking longer than usual". */
function useElapsed() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setS((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, []);
  return s;
}

/**
 * Says what is happening while a booking goes through, and how long it may take,
 * instead of a bare spinner.
 */
export function PaymentProgress({ stage, method }: { stage: "hold" | "pay"; method: PayMethod }) {
  const elapsed = useElapsed();
  const steps = [
    { key: "hold", title: "Holding your slot", time: "About 2 seconds" },
    {
      key: "pay",
      title: method === "upi" ? "Waiting for your UPI app" : method === "card" ? "Checking your card with the bank" : "Waiting for your bank",
      time: method === "upi" ? "Approve the request in your UPI app. Usually under 30 seconds" : "Usually under 30 seconds",
    },
    { key: "done", title: "Confirming your booking", time: "A second after payment" },
  ];
  const at = stage === "hold" ? 0 : 1;

  return (
    <div className="rounded-2xl border border-brand/30 bg-brand-tint p-4" role="status" aria-live="polite">
      {/* Keyed by step, so its clock restarts when the next step begins. */}
      <StageBar key={stage} at={at} total={steps.length} title={steps[at].title} expectSeconds={stage === "hold" ? 2 : 30} />
      <ol className="mt-4 space-y-3">
        {steps.map((st, i) => (
          <li key={st.key} className="flex gap-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                i < at ? "bg-brand text-white" : i === at ? "bg-white text-brand ring-2 ring-brand" : "bg-white text-zinc-400 ring-1 ring-black/10"
              }`}
            >
              {i < at ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i === at ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : i + 1}
            </span>
            <div>
              <p className={`text-sm font-bold ${i <= at ? "text-black" : "text-zinc-500"}`}>{st.title}</p>
              {i === at && <p className="text-xs text-zinc-700">{st.time}</p>}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex items-start gap-1.5 border-t border-brand/20 pt-3 text-xs font-medium text-black">
        <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-brand" />
        {elapsed >= 15
          ? "Still working. Slow networks can take up to a minute. Don't pay again: you won't be charged twice."
          : "Keep this page open. Don't refresh or go back."}
      </p>
    </div>
  );
}

/**
 * The overall bar: finished steps fill it for real; inside the current step it
 * creeps forward against the usual time, but never past that step's share.
 */
function StageBar({ at, total, title, expectSeconds }: { at: number; total: number; title: string; expectSeconds: number }) {
  const elapsed = useElapsed();
  const within = Math.min(0.9, elapsed / expectSeconds);
  const percent = Math.round(((at + within) / total) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-bold text-black">
          Step {at + 1} of {total} · {title}
        </span>
        <span className="font-bold tabular-nums text-brand">{percent}%</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <span className="block h-full rounded-full bg-brand transition-[width] duration-700 ease-out" style={{ width: `${Math.max(4, percent)}%` }} />
      </div>
      <p className="mt-1 text-[11px] tabular-nums text-zinc-700">{elapsed}s on this step</p>
    </div>
  );
}

export type PaymentProblemKind = "declined" | "failed" | "lost";

/**
 * A payment that didn't go through, said plainly: what happened, that no money
 * was taken (when that's true), and what to do next.
 */
export function PaymentProblem({
  kind,
  method,
  detail,
  onRetry,
  onOtherMethod,
}: {
  kind: PaymentProblemKind;
  method: PayMethod;
  detail?: string | null;
  onRetry: () => void;
  onOtherMethod: () => void;
}) {
  const copy = {
    declined: {
      title: `Your ${methodName(method)} payment was declined`,
      body: "Your bank said no to this payment. This can happen with daily limits or a wrong PIN.",
      money: "No money was taken from your account.",
    },
    failed: {
      title: "The payment didn't finish",
      body: detail ?? "The payment was cancelled before it completed.",
      money: "No money was taken from your account.",
    },
    lost: {
      title: "We lost the connection while you were paying",
      body: "We can't tell yet whether the payment finished. Check My bookings first: if it's there, you're booked.",
      money: "If money left your account but there is no booking, it is returned to you. Message support if you don't see it back.",
    },
  }[kind];

  return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-4" role="alert">
      <p className="flex items-start gap-2 text-sm font-bold text-red-800">
        <AlertCircle className="mt-px h-4 w-4 shrink-0" /> {copy.title}
      </p>
      <p className="mt-1.5 text-sm text-red-900">{copy.body}</p>
      <p className="mt-2 rounded-xl bg-white px-3 py-2 text-sm font-bold text-black">{copy.money}</p>
      <div className="mt-3 grid gap-2">
        {kind === "lost" ? (
          <>
            <a href="/bookings">
              <Button type="button" variant="accent" size="lg" className="w-full">
                Check my bookings
              </Button>
            </a>
            <Button type="button" variant="outline" size="lg" className="w-full" onClick={onRetry}>
              Try paying again
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="accent" size="lg" className="w-full" onClick={onRetry}>
              Try again with {methodName(method)}
            </Button>
            <Button type="button" variant="outline" size="lg" className="w-full" onClick={onOtherMethod}>
              Pay another way
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
