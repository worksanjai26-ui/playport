"use client";

import { ArrowDownUp, ChevronDown, TrendingDown, TrendingUp } from "lucide-react";
import { BottomSheet, Chip } from "@/components/ui/bottom-sheet";
import type { SortKey } from "@/lib/explore-filters";
import { SORT_OPTIONS } from "@/lib/venue-sort";

const TREND = { up: TrendingUp, down: TrendingDown };

/** The Sort button: says which sort is on. */
export function SortChip({ sort, onClick }: { sort: SortKey; onClick: () => void }) {
  const option = SORT_OPTIONS.find((o) => o.key === sort) ?? SORT_OPTIONS[0];
  const Icon = option.trend ? TREND[option.trend] : ArrowDownUp;
  return (
    <Chip selected={sort !== "popular"} onClick={onClick}>
      <Icon className="h-4 w-4" aria-hidden />
      {/* Phones show just "Sort" until a sort is picked, so Sort, Filters and Map fit on one line. */}
      {sort === "popular" ? (
        <>
          <span className="sm:hidden">Sort</span>
          <span className="hidden sm:inline">Sort: {option.short}</span>
        </>
      ) : (
        <>
          <span className="sr-only">Sorted by {option.label}</span>
          <span aria-hidden>{option.short}</span>
        </>
      )}
      <ChevronDown className="hidden h-4 w-4 sm:block" />
    </Chip>
  );
}

/** The list of sorts. Picking one closes it. */
export function SortSheet({
  open,
  sort,
  onPick,
  onClose,
}: {
  open: boolean;
  sort: SortKey;
  onPick: (sort: SortKey) => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title="Sort by">
      <div role="radiogroup" aria-label="Sort by" className="flex flex-col gap-4 pt-2 pb-3">
        {SORT_OPTIONS.map((o) => {
          const on = sort === o.key;
          return (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                onPick(o.key);
                onClose();
              }}
              className="flex min-h-11 items-center gap-4 text-left text-base font-semibold text-black cursor-pointer"
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  on ? "border-brand" : "border-black/20"
                }`}
              >
                {on && <span className="h-3 w-3 rounded-full bg-brand" />}
              </span>
              {o.label}
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
