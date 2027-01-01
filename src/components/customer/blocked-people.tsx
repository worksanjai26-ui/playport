"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Search, UserRoundX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { setBlocked } from "@/lib/blocked-chats";
import { forgivingScore } from "@/lib/search/forgiving";
import type { BlockedPerson } from "@/services/safety.service";

/** A list this long gets a search box. */
const SEARCH_FROM = 8;

/** Settings, Blocked accounts: everyone you blocked, with a way to undo it. */
export function BlockedPeople({ people: initial }: { people: BlockedPerson[] }) {
  useHideBottomNav(true);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function unblock(p: BlockedPerson) {
    setBusyId(p.id);
    setError(null);
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BLOCK", userId: p.id, active: false }),
    }).catch(() => null);
    setBusyId(null);
    if (!res?.ok) return setError(`Couldn't unblock ${p.full_name}. Check your internet and try again.`);
    // Chats remember blocks on this device too.
    if (p.username) setBlocked(p.username.toLowerCase(), false);
    setPeople((list) => list.filter((x) => x.id !== p.id));
    // Their posts show again everywhere.
    router.refresh();
  }

  const q = query.trim().replace(/^@/, "");
  const shown = q ? people.filter((p) => Math.max(forgivingScore(q, p.full_name), forgivingScore(q, p.username)) > 0) : people;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pt-2 pb-10 sm:px-6 lg:pt-6">
      <h1 className="hidden text-2xl font-bold text-black lg:block">Blocked accounts</h1>
      {people.length === 0 ? (
        <EmptyState
          icon={UserRoundX}
          title="No blocked accounts"
          body="When you block someone from their profile or a chat, they show up here."
          action={{ label: "Back to Settings", href: "/settings" }}
        />
      ) : (
        <>
          <p className="text-[13px] text-zinc-600 lg:mt-1">
            {people.length === 1 ? "1 account" : `${people.length} accounts`}. They can&apos;t comment on your posts, and you don&apos;t see theirs.
          </p>
          {initial.length >= SEARCH_FROM && (
            <label className="search-field mt-3">
              <Search className="h-5 w-5 shrink-0" aria-hidden />
              <span className="sr-only">Search blocked accounts</span>
              <input
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search blocked accounts"
                className="w-full min-w-0 bg-transparent font-medium text-black outline-none"
              />
            </label>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm font-medium text-red-700">
              {error}
            </p>
          )}
          {shown.length === 0 ? (
            <p className="mt-6 text-sm text-zinc-600">No blocked account matches &ldquo;{q}&rdquo;. Check the spelling.</p>
          ) : (
            <ul className="mt-3 divide-y divide-black/5 overflow-hidden rounded-2xl border border-black/10 bg-white">
              {shown.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-zinc-100">
                    <Image src={p.avatar_url} alt="" fill sizes="40px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base text-black">{p.full_name}</span>
                    {p.username && <span className="block truncate text-[13px] text-zinc-500">@{p.username}</span>}
                  </span>
                  <Button type="button" variant="outline" loading={busyId === p.id} onClick={() => unblock(p)} aria-label={`Unblock ${p.full_name}`}>
                    Unblock
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
