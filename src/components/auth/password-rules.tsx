import { Check } from "lucide-react";

export function passwordRules(pw: string) {
  return [
    { ok: pw.length >= 8, label: "At least 8 characters" },
    { ok: /[A-Za-z]/.test(pw), label: "At least one letter" },
    { ok: /\d/.test(pw), label: "At least one number" },
  ];
}

/** Password rules shown before typing; each turns into a green circle with a white tick when met. */
export function PasswordRules({ password, id = "password-hint" }: { password: string; id?: string }) {
  return (
    <ul id={id} className="mb-1.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs" aria-label="Password rules">
      {passwordRules(password).map((r) => (
        <li key={r.label} className={`flex items-center gap-1.5 ${r.ok ? "font-semibold text-emerald-700" : "text-zinc-600"}`}>
          <span
            aria-hidden
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
              r.ok ? "bg-emerald-600 text-white" : "border-[1.5px] border-zinc-400 bg-white"
            }`}
          >
            {r.ok && <Check className="animate-chip-in h-3 w-3" strokeWidth={3.5} />}
          </span>
          {r.label}
          <span className="sr-only">{r.ok ? "(done)" : "(not yet)"}</span>
        </li>
      ))}
    </ul>
  );
}
