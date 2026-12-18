"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  /** Second line under the label, e.g. a price. */
  hint?: string;
  /** Options with the same group are listed under one heading. */
  group?: string;
}

/**
 * PlayPort dropdown (replaces the browser's native <select>).
 * Opens as an origin-aware popover (flips up near the bottom of the screen),
 * marks the chosen option with a check, and works fully from the keyboard:
 * arrows, Home/End, Enter/Space, Escape, and type-to-jump.
 */
export function Select<T extends string | number>({
  value,
  onChange,
  options,
  ariaLabel,
  labelledBy,
  variant = "field",
  icon: Icon,
  className = "",
  menuClassName = "",
}: {
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  ariaLabel?: string;
  labelledBy?: string;
  /** field = bordered input look; inline = bare text inside another control. */
  variant?: "field" | "inline";
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  className?: string;
  menuClassName?: string;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [placeUp, setPlaceUp] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const selected = options[selectedIndex];

  function openMenu() {
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(i: number) {
    const opt = options[i];
    if (opt) onChange(opt.value);
    setOpen(false);
    buttonRef.current?.focus();
  }

  // Flip upwards when there isn't room below.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const r = buttonRef.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    setPlaceUp(below < 300 && r.top > below);
  }, [open]);

  // Keep the active option in view.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  // Close on outside tap.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => Math.min(last, a + 1));
        return;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        return;
      case "Home":
        e.preventDefault();
        setActive(0);
        return;
      case "End":
        e.preventDefault();
        setActive(last);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        return;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        return;
      case "Tab":
        setOpen(false);
        return;
    }
    // Type-to-jump: "ve" goes to Velachery.
    if (e.key.length === 1 && /\S/.test(e.key)) {
      const now = Date.now();
      typed.current.text = now - typed.current.at > 700 ? e.key : typed.current.text + e.key;
      typed.current.at = now;
      const q = typed.current.text.toLowerCase();
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(q));
      if (hit >= 0) setActive(hit);
    }
  }

  const trigger =
    variant === "field"
      ? "h-11 w-full rounded-xl border border-black/10 bg-white px-3 text-sm font-semibold text-black hover:border-black/30 focus-visible:border-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/10"
      : "h-9 rounded-lg px-1 text-sm font-semibold text-black hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20";

  return (
    <div ref={wrapRef} className={`relative ${variant === "field" ? "w-full" : ""} ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`flex items-center gap-2 text-left cursor-pointer ${trigger}`}
      >
        {Icon && <Icon className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} />}
        <span className="min-w-0 flex-1 truncate tabular-nums">{selected?.label ?? "Choose"}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-600 transition-transform duration-250 ease-[var(--ease-out-strong)] ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          tabIndex={-1}
          className={`animate-menu-pop absolute left-0 z-50 max-h-72 min-w-full overflow-y-auto overscroll-contain rounded-2xl border border-black/10 bg-white p-1.5 shadow-layered-lg ${
            variant === "inline" ? "w-60" : ""
          } ${placeUp ? "bottom-full mb-2 origin-bottom-left" : "top-full mt-2 origin-top-left"} ${menuClassName}`}
        >
          {options.map((opt, i) => {
            const isSelected = opt.value === value;
            const showGroup = opt.group && opt.group !== options[i - 1]?.group;
            return (
              <li key={String(opt.value)} role="presentation">
                {showGroup && (
                  <p className="px-3 pt-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-600" aria-hidden>
                    {opt.group}
                  </p>
                )}
                <div
                  id={`${id}-opt-${i}`}
                  role="option"
                  aria-selected={isSelected}
                  data-index={i}
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(i)}
                  className={`flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-2 text-sm cursor-pointer ${
                    i === active ? "bg-zinc-100" : ""
                  } ${isSelected ? "font-semibold text-black" : "text-zinc-800"}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{opt.label}</span>
                    {opt.hint && <span className="block truncate text-xs font-normal text-zinc-600">{opt.hint}</span>}
                  </span>
                  <Check className={`h-4 w-4 shrink-0 text-brand ${isSelected ? "" : "invisible"}`} strokeWidth={2.5} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
