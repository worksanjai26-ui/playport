"use client";

/** The 6-digit code box shown after the password step, with resend and back. */
export function OtpField({
  email,
  value,
  onChange,
  onComplete,
  busy = false,
  onResend,
  onBack,
}: {
  email: string;
  value: string;
  onChange: (code: string) => void;
  /** All 6 digits are in (typed, pasted or filled in by the phone): check the code without another tap. */
  onComplete: (code: string) => void;
  /** The code is being checked. */
  busy?: boolean;
  onResend: () => void;
  onBack: () => void;
}) {
  return (
    <div>
      <p className="rounded-xl bg-brand-tint px-3 py-2.5 text-sm text-black">
        We emailed a code to <strong className="break-all">{email}</strong>. Check spam if you don&apos;t see it.
      </p>
      <label htmlFor="otp" className="mt-3 block text-sm font-semibold text-black">
        6-digit code
      </label>
      <input
        id="otp"
        autoFocus
        autoComplete="one-time-code"
        inputMode="numeric"
        value={value}
        readOnly={busy}
        onChange={(e) => {
          const code = e.target.value.replace(/\D/g, "").slice(0, 6);
          if (code === value) return;
          onChange(code);
          if (code.length === 6) onComplete(code);
        }}
        placeholder="••••••"
        className="mt-1 h-14 w-full rounded-2xl border border-black/15 bg-white text-center text-2xl font-bold tracking-[0.5em] text-black outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
      />
      <div className="flex items-center justify-between text-sm">
        <button type="button" onClick={onBack} className="min-h-11 cursor-pointer font-semibold text-zinc-600">
          Change details
        </button>
        <button type="button" onClick={onResend} className="min-h-11 cursor-pointer font-bold text-brand">
          Send a new code
        </button>
      </div>
    </div>
  );
}
