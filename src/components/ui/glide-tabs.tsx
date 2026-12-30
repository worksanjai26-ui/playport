"use client";

import type { LucideIcon } from "lucide-react";

export interface GlideTabItem<T extends string> {
  key: T;
  label: string;
  icon?: LucideIcon;
  badge?: number;
}

/**
 * Segmented tabs with an orange pill that glides to the selected tab.
 * Equal-width tabs, so the pill moves with a pure transform (smooth, no layout work).
 */
export function GlideTabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  iconOnly = false,
  compact = false,
  className = "",
}: {
  items: GlideTabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  ariaLabel: string;
  iconOnly?: boolean;
  /** Smaller text and icons, for long labels that must not be cut. */
  compact?: boolean;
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
      className={`relative grid rounded-full bg-zinc-200/70 p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute top-1 bottom-1 left-1 rounded-full bg-brand transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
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
            className={`relative z-10 flex h-10 min-w-0 items-center justify-center px-2 font-semibold ${compact ? "gap-1 text-[13px]" : "gap-1.5 text-sm max-[374px]:gap-1 max-[374px]:px-1 max-[374px]:text-[13px]"} transition-colors duration-300 cursor-pointer rounded-full ${active ? "text-[#fff]" : "text-zinc-600 hover:text-black"}`}
          >
            {Icon && <Icon className={`${compact ? "h-4 w-4" : "h-[18px] w-[18px]"} shrink-0 ${item.badge ? "max-[374px]:hidden" : ""}`} />}
            {!iconOnly && <span className={compact ? "whitespace-nowrap" : "truncate"}>{item.label}</span>}
            {item.badge ? (
              <span className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums transition-colors duration-300 ${active ? "bg-[#fff] text-brand" : "bg-brand text-[#fff]"}`}>
                {item.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
