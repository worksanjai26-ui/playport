"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Search, X } from "lucide-react";

/** The movement starts with whichever shows first, the loading screen or the search, and the other joins in partway. */
let tapped = false;
let startedAt = 0;
/** A picture of the tabs beside the button, which shrink into Back. */
let tabs: Node | null = null;

/** The round search button beside a page's tabs. It stretches into the search bar when tapped,
    while the tabs before it shrink into the back button. With `onOpen`, screens wide enough for two
    columns search right there, in place of the tabs, instead of opening `href`. */
export function SearchButton({ href, label, onOpen }: { href: string; label: string; onOpen?: () => void }) {
  return (
    <Link
      href={href}
      transitionTypes={["swap"]}
      aria-label={label}
      title={label}
      onClick={(e) => {
        tapped = true;
        tabs = e.currentTarget.previousElementSibling?.cloneNode(true) ?? null;
        if (!onOpen || e.ctrlKey || e.metaKey || e.shiftKey || !window.matchMedia("(min-width: 768px)").matches) return;
        e.preventDefault();
        onOpen();
      }}
      className="search-round"
    >
      <Search className="h-5 w-5 shrink-0" />
    </Link>
  );
}

/** The bar at the top of a search screen: Back, and the field the round button turns into. */
export function SearchBar({
  label,
  placeholder,
  value,
  onChange,
  onSubmit,
  onBack,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onBack: () => void;
}) {
  const motion = useOpening();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      style={motion}
      data-opening={motion ? "" : undefined}
      className="search-bar flex items-center gap-3"
    >
      {motion && <ShrinkingTabs />}
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back"
        className="search-back flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-black cursor-pointer"
      >
        <ChevronLeft className="-ml-0.5 h-6 w-6" />
      </button>
      <label className="search-field min-w-0 flex-1">
        <Search className="h-5 w-5 shrink-0" />
        <span className="sr-only">{label}</span>
        <input
          // Opening search is the user asking to type, so the keyboard comes up right away.
          autoFocus
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full min-w-0 bg-transparent font-medium text-black outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search text"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-300/70 text-black cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </label>
    </form>
  );
}

/** The same bar while the search loads, so it starts stretching the moment you tap. */
export function SearchBarLoading({ placeholder }: { placeholder: string }) {
  const motion = useOpening();
  return (
    <div role="status" className="mx-auto w-full max-w-[720px] px-4 pt-1.5 sm:px-6 sm:pt-[22px]">
      <span className="sr-only">Opening search</span>
      <div aria-hidden style={motion} data-opening={motion ? "" : undefined} className="search-bar flex items-center gap-3">
        {motion && <ShrinkingTabs />}
        <span className="search-back flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-black">
          <ChevronLeft className="-ml-0.5 h-6 w-6" />
        </span>
        <span className="search-field min-w-0 flex-1">
          <Search className="h-5 w-5 shrink-0" />
          <span className="search-hint truncate">{placeholder}</span>
        </span>
      </div>
    </div>
  );
}

/** The tabs you just left, closing up into the back button. Gone once the movement ends. */
function ShrinkingTabs() {
  return (
    <span aria-hidden inert className="search-tabs">
      <span
        className="search-tabs-picture"
        ref={(el) => {
          if (el && tabs) el.replaceChildren(tabs.cloneNode(true));
        }}
      />
      <span className="search-tabs-back">
        <ChevronLeft className="-ml-0.5 h-6 w-6" />
      </span>
    </span>
  );
}

/** How far into the movement to start. Nothing moves when search wasn't opened from the round button. */
function useOpening() {
  const [style] = useState(() => {
    if (tapped) {
      tapped = false;
      startedAt = performance.now();
    }
    const ago = performance.now() - startedAt;
    return startedAt && ago < 1000 ? ({ "--opened": `${-Math.round(ago)}ms` } as React.CSSProperties) : undefined;
  });
  return style;
}
