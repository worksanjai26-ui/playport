import { Check } from "lucide-react";

/** Shows where the user is in a multi-step flow: done steps get a tick, the current one is highlighted. */
export function StepProgress({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex min-w-0 items-center gap-1.5" aria-label={`Step ${Math.min(current + 1, steps.length)} of ${steps.length}`}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-1.5" aria-current={active ? "step" : undefined}>
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors duration-200 ${
                done ? "bg-emerald-600 text-white" : active ? "bg-black text-white" : "bg-zinc-200 text-zinc-700"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span className={`truncate text-xs font-semibold ${active || done ? "text-black" : "text-zinc-600"}`}>
              {label}
            </span>
            {i < steps.length - 1 && (
              <span className="h-0.5 min-w-3 flex-1 overflow-hidden rounded-full bg-zinc-200">
                <span
                  className={`block h-full bg-emerald-600 transition-[width] duration-300 ${done ? "w-full" : "w-0"}`}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
