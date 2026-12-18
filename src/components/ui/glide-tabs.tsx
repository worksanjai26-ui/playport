"use client";

import type { LucideIcon } from "lucide-react";

export interface GlideTabItem<T extends string> {
  key: T;
  label: string;
  icon?: LucideIcon;
  badge?: number;
}

/**
 * Segmented tabs with a pill that glides to the selected tab.
 * Equal-width tabs, so the pill moves with a pure transform (smooth, no layout work).
 */
export function GlideTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  iconOnly = false,
  className = "",
}: {
  items: GlideTabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  ariaLabel: string;
  iconOnly?: boolean;
  className?: string;
}) {
  const index = Math.max(
    0,
    items.findIndex((i) => i.key === value)
  );

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`relative grid rounded-xl bg-zinc-100 p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute top-1 bottom-1 left-1 rounded-lg bg-white shadow-layered transition-transform duration-[420ms] ease-[cubic-bezier(0.34,1.4,0.64,1)] motion-reduce:transition-none"
        style={{
          width: `calc((100% - 0.5rem) / ${items.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={iconOnly ? item.label : undefined}
            title={iconOnly ? item.label : undefined}
            onClick={() => onChange(item.key)}
            className={`relative z-10 flex h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors cursor-pointer ${
              active ? "text-black" : "text-zinc-600 hover:text-black"
            }`}
          >
            {Icon && <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-brand" : ""}`} />}
            {!iconOnly && <span className="truncate">{item.label}</span>}
            {item.badge ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-bold text-white tabular-nums">
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
