"use client";

/** Animated on/off switch (knob slides, track fills). Use for instant settings, not form consent. */
export function Switch({
  checked,
  onChange,
  label,
  id,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  id?: string;
  disabled?: boolean;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-transparent transition-colors duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
        checked ? "bg-emerald-600" : "bg-zinc-400"
      }`}
    >
      <span
        aria-hidden
        className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(0.3,1.4,0.5,1)] motion-reduce:transition-none ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}
