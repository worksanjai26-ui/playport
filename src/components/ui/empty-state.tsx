import Link from "next/link";
import type { LucideIcon } from "lucide-react";

/**
 * An empty screen that doesn't look broken: says what will show up here,
 * why it's empty now, and gives exactly one next step.
 */
export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  compact = false,
  className = "",
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: { label: string; href: string } | { label: string; onClick: () => void };
  compact?: boolean;
  className?: string;
}) {
  const btn =
    "mt-4 inline-flex h-11 items-center justify-center rounded-full bg-brand px-5 text-sm font-bold text-white active:scale-[0.97] transition-transform cursor-pointer";
  return (
    <div className={`rounded-2xl border border-dashed border-zinc-300 bg-white text-center ${compact ? "p-5" : "p-8"} ${className}`}>
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-tint text-brand">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="mt-3 text-base font-bold text-black">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-600">{body}</p>
      {action &&
        ("href" in action ? (
          <Link href={action.href} className={btn}>
            {action.label}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className={btn}>
            {action.label}
          </button>
        ))}
    </div>
  );
}
