"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLeaveSearch } from "@/hooks/use-leave-search";
import { ArrowLeft, ArrowUpRight, Clock, MapPin, Search, TrendingUp, Trophy, X } from "lucide-react";
import { forgivingScore } from "@/lib/search/forgiving";
import { CHENNAI_LOCALITIES } from "@/lib/location/chennai";
import {
  addRecentSearch,
  clearRecentSearches,
  removeRecentSearch,
  useRecentSearches,
} from "@/lib/recent-searches";
import { RecentlyViewed } from "@/components/customer/recently-viewed";
import type { Category, VenueSummary } from "@/types";

const POPULAR = ["Turf in Velachery", "Badminton", "Swimming pool", "Cricket nets", "PS5 gaming", "Gym near OMR"];

type Suggestion = { kind: "sport" | "area" | "venue"; label: string; detail: string; href: string };

/** Full-screen search: recent and popular searches first, instant suggestions as you type. */
export function SearchScreen({
  initialQuery,
  categories,
  venues,
}: {
  initialQuery: string;
  categories: Category[];
  venues: VenueSummary[];
}) {
  const router = useRouter();
  const { leaving, leave } = useLeaveSearch("/explore");
  const [query, setQuery] = useState(initialQuery);
  const recent = useRecentSearches();
  const q = query.trim();

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!q) return [];
    const pool: Suggestion[] = [
      ...categories.map((c) => ({ kind: "sport" as const, label: c.name, detail: "Sport", href: `/explore?category=${c.slug}` })),
      ...CHENNAI_LOCALITIES.filter((l) => l.city !== "All").map((l) => ({
        kind: "area" as const,
        label: l.name.split(",")[0],
        detail: "Area",
        href: `/explore?locality=${encodeURIComponent(l.name)}`,
      })),
      ...venues.map((v) => ({ kind: "venue" as const, label: v.name, detail: v.locality, href: `/venues/${v.slug}` })),
    ];
    return pool
      .map((s) => ({ s, score: forgivingScore(q, s.label) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((r) => r.s);
  }, [q, categories, venues]);

  function searchFor(term: string) {
    const t = term.trim();
    if (!t) return;
    addRecentSearch(t);
    router.push(`/explore?q=${encodeURIComponent(t)}`);
  }

  function openSuggestion(s: Suggestion) {
    addRecentSearch(s.label);
    router.push(s.href);
  }

  const rowClass =
    "flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-[15px] font-medium text-black hover:bg-zinc-100 active:bg-zinc-100 cursor-pointer";

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-3 pb-10 sm:px-6">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          searchFor(query);
        }}
        className="flex items-center gap-2"
      >
        <button
          type="button"
          onClick={leave}
          aria-label="Go back"
          className={`${leaving ? "animate-back-out" : "animate-back-in"} flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white text-black active:scale-95 transition-transform cursor-pointer`}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <label className={`${leaving ? "animate-search-unshift" : "animate-search-shift"} flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full bg-zinc-100 px-4 focus-within:ring-2 focus-within:ring-brand`}>
          <Search className="h-5 w-5 shrink-0 text-zinc-600" />
          <span className="sr-only">Search arenas, sports or areas</span>
          <input
            // Opening search is the user asking to type, so the keyboard comes up right away.
            autoFocus
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search arena, sport or area"
            className="w-full min-w-0 bg-transparent text-[15px] font-medium text-black placeholder:text-[13px] placeholder:font-normal placeholder:text-zinc-500 outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search text"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-300/70 text-black cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
      </form>

      {q ? (
        <section aria-label="Suggestions" className="mt-4">
          <ul>
            {suggestions.map((s) => (
              <li key={`${s.kind}-${s.label}`}>
                <button type="button" onClick={() => openSuggestion(s)} className={rowClass}>
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
                    {s.kind === "sport" ? <Trophy className="h-4 w-4" /> : s.kind === "area" ? <MapPin className="h-4 w-4" /> : <Search className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{s.label}</span>
                    <span className="block text-xs text-zinc-500">{s.detail}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => searchFor(query)}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand text-sm font-bold text-white active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Search className="h-4 w-4" /> See all results for &ldquo;{q}&rdquo;
          </button>
        </section>
      ) : (
        <div className="mt-6 space-y-6">
          <RecentlyViewed />
          {recent.length > 0 && (
            <section aria-labelledby="recent-heading">
              <div className="flex items-center justify-between">
                <h2 id="recent-heading" className="text-base font-bold text-black">Recent searches</h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="h-10 px-1 text-sm font-semibold text-brand cursor-pointer"
                >
                  Clear recent
                </button>
              </div>
              <ul className="mt-1">
                {recent.map((term) => (
                  <li key={term} className="flex items-center">
                    <button type="button" onClick={() => searchFor(term)} className={rowClass}>
                      <Clock className="h-5 w-5 shrink-0 text-zinc-500" />
                      <span className="min-w-0 flex-1 truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecentSearch(term)}
                      aria-label={`Remove ${term} from recent searches`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="popular-heading">
            <h2 id="popular-heading" className="text-base font-bold text-black">Popular in Chennai</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {POPULAR.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => searchFor(term)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 text-sm font-semibold text-black active:scale-95 transition-transform cursor-pointer"
                >
                  <TrendingUp className="h-4 w-4 text-brand" /> {term}
                </button>
              ))}
            </div>
          </section>

          {recent.length === 0 && (
            <p className="text-sm text-zinc-500">
              Search by sport, area or arena name. Small typos are fine, and your searches will show up here.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
