"use client";

import Image from "next/image";
import Link from "next/link";
import { Bookmark, Heart, Sparkles } from "lucide-react";
import { SaveVenueButton } from "@/components/customer/save-venue-button";
import { useRecentVenues } from "@/components/customer/recently-viewed";
import { useSavedVenueIds } from "@/lib/saved-venues";

/** One-line "how to fill this" hint with the actual icon to tap. */
export function TinyHint({ icon: Icon, children }: { icon: typeof Bookmark; children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-1.5 text-xs text-zinc-600">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
        <Icon className="h-3.5 w-3.5" />
      </span>
      {children}
    </p>
  );
}

/**
 * Empty saved arenas: a tiny hint, then arenas this person opened lately with
 * a Save button on each, so one tap fills the list.
 */
export function SavedArenasEmpty() {
  const saved = useSavedVenueIds();
  const ideas = useRecentVenues()
    .filter((v) => !saved.includes(v.id))
    .slice(0, 3);

  return (
    <div className="rounded-2xl border border-dashed border-black/15 bg-white p-4 sm:col-span-2">
      <TinyHint icon={Bookmark}>Tap Save (the bookmark) on any arena to keep it here.</TinyHint>
      {ideas.length > 0 ? (
        <>
          <p className="mt-3 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-zinc-500">
            <Sparkles className="h-3.5 w-3.5 text-brand" /> From what you viewed
          </p>
          <ul className="mt-2 space-y-2">
            {ideas.map((v) => (
              <li key={v.id} className="animate-fade-up flex items-center gap-3">
                <Link href={`/venues/${v.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-zinc-200">
                    <Image src={v.image} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-black">{v.name}</span>
                    <span className="block truncate text-xs text-zinc-600">{v.locality}</span>
                  </span>
                </Link>
                <SaveVenueButton venueId={v.id} venueName={v.name} variant="plain" className="shrink-0" />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Link href="/explore" className="mt-3 inline-flex h-10 items-center rounded-full bg-brand px-4 text-sm font-bold text-white">
          Explore arenas
        </Link>
      )}
    </div>
  );
}

/** Empty saved or liked moments: the icon to tap, and where to find moments. */
export function MomentsEmpty({ kind }: { kind: "saved" | "liked" }) {
  return (
    <div className="rounded-2xl border border-dashed border-black/15 bg-white p-4">
      <TinyHint icon={kind === "saved" ? Bookmark : Heart}>
        {kind === "saved" ? "Tap the bookmark on a moment to keep it here." : "Tap the heart on a moment and it shows up here."}
      </TinyHint>
      <Link href="/community" className="mt-3 inline-flex h-10 items-center rounded-full border border-black/10 px-4 text-sm font-bold text-black">
        Browse moments
      </Link>
    </div>
  );
}
