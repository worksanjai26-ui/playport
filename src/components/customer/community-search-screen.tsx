"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useLeaveSearch } from "@/hooks/use-leave-search";
import { ArrowLeft, ArrowUpRight, Clock, Hash, Plus, Search, TrendingUp, Trophy, X } from "lucide-react";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { forgivingScore } from "@/lib/search/forgiving";
import { communityRecent } from "@/lib/recent-searches";
import type { CommunityPost, SocialUserProfile } from "@/types";

type Suggestion =
  | { kind: "athlete"; label: string; detail: string; avatar: string; verified: boolean; href: string }
  | { kind: "tag" | "sport"; label: string; detail: string; term: string };

/**
 * Full-screen Community search: recent and popular searches first,
 * then athletes, hashtags and sports as you type.
 */
export function CommunitySearchScreen({
  initialQuery,
  posts,
  profiles,
}: {
  initialQuery: string;
  posts: CommunityPost[];
  profiles: SocialUserProfile[];
}) {
  const router = useRouter();
  const { leaving, leave } = useLeaveSearch("/community");
  const [query, setQuery] = useState(initialQuery);
  const recent = communityRecent.use();
  const q = query.trim().replace(/^[@#]/, "");

  // Most used hashtags right now, with how many moments use each.
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of posts) for (const h of p.hashtags) count.set(h.replace(/^#/, ""), (count.get(h.replace(/^#/, "")) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]);
  }, [posts]);
  const sports = useMemo(() => {
    const count = new Map<string, number>();
    for (const p of posts) if (p.sport_category) count.set(p.sport_category, (count.get(p.sport_category) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]);
  }, [posts]);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!q) return [];
    const pool: { s: Suggestion; keys: string[] }[] = [
      ...profiles.map((p) => ({
        s: {
          kind: "athlete" as const,
          label: p.username,
          detail: [p.full_name, p.favorite_sports.slice(0, 2).join(", ")].filter(Boolean).join(" • "),
          avatar: p.avatar_url,
          verified: Boolean(p.is_verified),
          href: `/community/users/${encodeURIComponent(p.username)}`,
        },
        keys: [p.username, p.full_name, ...p.favorite_sports],
      })),
      ...tags.map(([t, n]) => ({
        s: { kind: "tag" as const, label: `#${t}`, detail: `${n} ${n === 1 ? "moment" : "moments"}`, term: `#${t}` },
        keys: [t],
      })),
      ...sports.map(([sp, n]) => ({
        s: { kind: "sport" as const, label: sp, detail: `Sport · ${n} ${n === 1 ? "moment" : "moments"}`, term: sp },
        keys: [sp],
      })),
    ];
    return pool
      .map(({ s, keys }) => ({ s, score: Math.max(...keys.map((k) => forgivingScore(q, k))) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((r) => r.s);
  }, [q, profiles, tags, sports]);

  function searchFor(term: string) {
    const t = term.trim();
    if (!t) return;
    communityRecent.add(t);
    router.push(`/community?q=${encodeURIComponent(t)}`);
  }

  function open(s: Suggestion) {
    if (s.kind === "athlete") {
      communityRecent.add(s.label);
      router.push(s.href);
    } else {
      searchFor(s.term);
    }
  }

  const rowClass =
    "flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-[15px] font-medium text-black hover:bg-zinc-100 active:bg-zinc-100 cursor-pointer";

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-3 pb-6 sm:px-6">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          searchFor(query);
        }}
        className="flex items-center gap-3"
      >
        <button
          type="button"
          onClick={leave}
          aria-label="Go back"
          // Same spot and size as the + on the feed, so the + turns into this arrow.
          className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-xs active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className={`${leaving ? "animate-morph-back-in" : "animate-morph-out"} absolute h-5 w-5`} strokeWidth={2.5} aria-hidden />
          <ArrowLeft className={`${leaving ? "animate-morph-back-out" : "animate-morph-in"} h-5 w-5`} strokeWidth={2.5} />
        </button>
        <label className="animate-search-grow flex h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-black/15 bg-white px-3.5 focus-within:ring-2 focus-within:ring-brand">
          <Search className="h-5 w-5 shrink-0 text-zinc-600" />
          <span className="sr-only">Search athletes and moments</span>
          <input
            // Opening search is the user asking to type, so the keyboard comes up right away.
            autoFocus
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search athletes, sports, #tags"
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
        <section aria-label="Suggestions" className="animate-fade-up mt-3">
          <ul>
            {suggestions.map((s) => (
              <li key={`${s.kind}-${s.label}`}>
                <button type="button" onClick={() => open(s)} className={rowClass}>
                  {s.kind === "athlete" ? (
                    <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-zinc-100">
                      <Image src={s.avatar} alt="" fill sizes="36px" className="object-cover" />
                    </span>
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700">
                      {s.kind === "tag" ? <Hash className="h-4 w-4" /> : <Trophy className="h-4 w-4" />}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1 truncate">
                      {s.label}
                      {s.kind === "athlete" && s.verified && <VerifiedTick />}
                    </span>
                    <span className="block truncate text-xs text-zinc-500">{s.detail}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400" />
                </button>
              </li>
            ))}
          </ul>
          {suggestions.length === 0 && (
            <p className="px-2 py-3 text-sm text-zinc-600">No athletes or tags start like that. Search all moments instead.</p>
          )}
          <button
            type="button"
            onClick={() => searchFor(query)}
            className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Search className="h-4 w-4" /> See all results for &ldquo;{query.trim()}&rdquo;
          </button>
        </section>
      ) : (
        <div className="animate-fade-up mt-4 space-y-4">
          {recent.length > 0 && (
            <section aria-labelledby="c-recent-heading">
              <div className="flex items-center justify-between">
                <h2 id="c-recent-heading" className="text-sm font-bold text-black">Recent searches</h2>
                <button type="button" onClick={communityRecent.clear} className="h-9 px-1 text-xs font-semibold text-brand cursor-pointer">
                  Clear recent
                </button>
              </div>
              <ul>
                {recent.slice(0, 4).map((term) => (
                  <li key={term} className="flex items-center">
                    <button type="button" onClick={() => searchFor(term)} className={`${rowClass} min-h-10 py-1.5 text-sm`}>
                      <Clock className="h-4 w-4 shrink-0 text-zinc-500" />
                      <span className="min-w-0 flex-1 truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => communityRecent.remove(term)}
                      aria-label={`Remove ${term} from recent searches`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {tags.length > 0 && (
            <section aria-labelledby="c-popular-heading">
              <h2 id="c-popular-heading" className="text-sm font-bold text-black">Popular in Community</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.slice(0, 8).map(([t]) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => searchFor(`#${t}`)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-black/10 bg-white px-2.5 text-xs font-semibold text-black active:scale-95 transition-transform cursor-pointer"
                  >
                    <TrendingUp className="h-3.5 w-3.5 text-zinc-500" /> #{t}
                  </button>
                ))}
              </div>
            </section>
          )}

          {sports.length > 0 && (
            <section aria-labelledby="c-sports-heading">
              <h2 id="c-sports-heading" className="text-sm font-bold text-black">Browse by sport</h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {sports.map(([sp]) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => searchFor(sp)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-black/10 bg-white px-2.5 text-xs font-semibold text-black active:scale-95 transition-transform cursor-pointer"
                  >
                    <Trophy className="h-3.5 w-3.5 text-zinc-500" /> {sp}
                  </button>
                ))}
              </div>
            </section>
          )}

          {recent.length === 0 && (
            <p className="text-xs text-zinc-500">
              Find players by name or @username, and moments by sport, arena or #hashtag. Small typos are fine.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
