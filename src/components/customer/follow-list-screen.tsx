"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock, Search, UserRound } from "lucide-react";
import { FollowButton } from "@/components/customer/follow-button";
import { EmptyState } from "@/components/ui/empty-state";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { VerifiedTick } from "@/components/ui/verified-tick";
import { useKeptText } from "@/hooks/use-kept-text";
import { setPlace, useRestorePlace } from "@/lib/place";
import type { FollowPerson } from "@/types";

type Tab = "followers" | "following";

/** Who follows a player, and who they follow: two tabs, a search box and one row per person. */
export function FollowListScreen({
  followers,
  following,
  hidden,
  initialTab,
}: {
  followers: FollowPerson[];
  following: FollowPerson[];
  hidden: boolean;
  initialTab: Tab;
}) {
  const [tab, setTabState] = useState<Tab>(initialTab);
  useRestorePlace((place) => {
    if (place.tab === "followers" || place.tab === "following") setTabState(place.tab);
  });
  function setTab(next: Tab) {
    setTabState(next);
    setPlace({ tab: next }, "replace");
  }
  const [query, setQuery] = useKeptText();
  // Follow taps are kept here, so a person in both lists shows the same button in each.
  const [changed, setChanged] = useState<Record<string, boolean>>({});

  if (hidden) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-2 pb-10 sm:px-6 lg:pt-6">
        <EmptyState icon={Lock} title="This list is private" body="This player only shows their followers to themselves." />
      </div>
    );
  }

  const list = tab === "followers" ? followers : following;
  const q = query.trim().toLowerCase().replace(/^@/, "");
  const shown = q ? list.filter((p) => p.username.toLowerCase().includes(q) || p.full_name.toLowerCase().includes(q)) : list;

  return (
    <div className="mx-auto max-w-2xl space-y-3 px-4 pt-2 pb-10 sm:px-6 lg:pt-6">
      <h1 className="sr-only">Followers and following</h1>
      <GlideTabs
        ariaLabel="Followers or following"
        value={tab}
        onChange={setTab}
        items={[
          { key: "followers", label: `${followers.length} ${followers.length === 1 ? "follower" : "followers"}` },
          { key: "following", label: `${following.length} following` },
        ]}
      />
      {list.length > 0 && (
        <label className="search-field">
          <Search className="h-[18px] w-[18px] shrink-0 text-zinc-500" />
          <span className="sr-only">Search this list</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-full min-w-0 bg-transparent text-base text-black outline-none placeholder:text-zinc-500"
          />
        </label>
      )}

      {list.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title={tab === "followers" ? "No followers yet" : "Not following anyone yet"}
          body={
            tab === "followers"
              ? "Players who follow this profile show up here."
              : "Players this profile follows show up here."
          }
          action={{ label: "Find players", href: "/community/search" }}
        />
      ) : shown.length === 0 ? (
        <p className="py-8 text-center text-[15px] text-zinc-600">Nobody here matches &ldquo;{query.trim()}&rdquo;.</p>
      ) : (
        <ul className="inset-list">
          {shown.map((p) => (
            <li key={p.id} className="flex items-center gap-3 pr-4 pl-4">
              <Link
                href={p.is_me ? "/profile" : `/community/users/${encodeURIComponent(p.username)}`}
                className="flex min-w-0 flex-1 items-center gap-3 py-2.5"
              >
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 text-lg font-bold text-zinc-700">
                  {p.avatar_url ? (
                    <Image src={p.avatar_url} alt="" fill sizes="48px" unoptimized={p.avatar_url.startsWith("/api/")} className="object-cover" />
                  ) : (
                    p.full_name.trim().charAt(0).toUpperCase()
                  )}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-base font-semibold text-black">
                    <span className="truncate">{p.username}</span>
                    {p.is_verified && <VerifiedTick />}
                  </span>
                  <span className="block truncate text-sm text-zinc-500">{p.is_me ? "You" : p.full_name}</span>
                </span>
              </Link>
              {!p.is_me && (
                <FollowButton
                  key={`${p.id}-${tab}`}
                  userId={p.id}
                  initialFollowing={changed[p.id] ?? p.is_following}
                  onChange={(on) => setChanged((c) => ({ ...c, [p.id]: on }))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
