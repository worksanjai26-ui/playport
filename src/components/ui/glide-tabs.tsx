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
  brand = false,
  className = "",
}: {
  items: GlideTabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  ariaLabel: string;
  iconOnly?: boolean;
  /** Fully rounded, with an orange pill and white text on the picked tab. */
  brand?: boolean;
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
      className={`relative grid bg-zinc-100 p-1 ${brand ? "rounded-full" : "rounded-2xl"} ${className}`}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className={`absolute top-1 bottom-1 left-1 shadow-layered transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${brand ? "rounded-full bg-brand" : "rounded-xl bg-white"}`}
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
            className={`relative z-10 flex h-10 min-w-0 items-center justify-center px-2 font-semibold ${brand ? "gap-1 text-[13px]" : "gap-1.5 text-sm"} transition-colors duration-300 cursor-pointer ${
              brand ? "rounded-full" : "rounded-xl"
            } ${active ? (brand ? "text-white" : "text-black") : "text-zinc-600 hover:text-black"}`}
          >
            {Icon && <Icon className={`${brand ? "h-4 w-4" : "h-[18px] w-[18px]"} shrink-0 ${active ? (brand ? "text-white" : "text-brand") : ""}`} />}
            {!iconOnly && <span className={brand ? "whitespace-nowrap" : "truncate"}>{item.label}</span>}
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
