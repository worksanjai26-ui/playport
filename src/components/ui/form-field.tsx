import { AlertCircle, Check } from "lucide-react";

/**
 * A field with a floating label: the label sits inside the box and moves up when you
 * focus or type. The format hint shows under the box before you type, an error that
 * explains the fix replaces nothing and adds below, and a green tick shows once it's right.
 *
 * `children` is the input (or a wrapper holding it); put anything that sits above the box,
 * like password rules, in `above`.
 */
export function FormField({
  id,
  label,
  hint,
  error,
  aside,
  above,
  valid,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  /** Text, or text with a link such as "Sign in instead". */
  error?: React.ReactNode;
  /** Small extra on the hint line, e.g. "Forgot password?" or "Available". */
  aside?: React.ReactNode;
  above?: React.ReactNode;
  /** Show the green tick: the value passes every check. */
  valid?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      {above}
      <div className="float-field relative">
        {children}
        <label htmlFor={id} className="float-label">
          {label}
        </label>
        {valid && !error && (
          <span className="float-valid animate-badge-pop" aria-hidden>
            <Check className="h-3.5 w-3.5" strokeWidth={3} />
          </span>
        )}
      </div>
      {(hint || aside) && (
        <div className="mt-1.5 flex items-start justify-between gap-3">
          {hint ? (
            <p id={`${id}-hint`} className="text-xs text-zinc-600">
              {hint}
            </p>
          ) : (
            <span />
          )}
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/** Props to wire an input to its FormField hint/error for screen readers + red state. */
export function fieldA11y(id: string, hint?: string, error?: string) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ");
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
  } as const;
}
