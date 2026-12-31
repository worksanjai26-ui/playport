import { AlertCircle, Check } from "lucide-react";

/**
 * A field with a floating label: the label sits inside the box and moves up when you
 * focus or type. A short error ("Enter email") shows right under the box, taking the
 * hint's place, and a green tick shows once it's right.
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
      {(error || hint || aside) && (
        <div className="mt-1.5 flex items-center justify-between gap-3">
          {error ? (
            <p id={`${id}-error`} role="alert" className="flex items-start gap-1.5 text-xs font-medium text-red-700">
              <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </p>
          ) : hint ? (
            <p id={`${id}-hint`} className="text-xs text-zinc-600">
              {hint}
            </p>
          ) : (
            <span />
          )}
          {aside && <div className="shrink-0">{aside}</div>}
        </div>
      )}
    </div>
  );
}

/** Props to wire an input to its FormField hint/error for screen readers + red state. */
export function fieldA11y(id: string, hint?: string, error?: string) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  } as const;
}
