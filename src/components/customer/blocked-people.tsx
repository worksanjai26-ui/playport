"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { setBlocked } from "@/lib/blocked-chats";
import type { BlockedPerson } from "@/services/safety.service";

/** Everyone you blocked, with a way to undo it. */
export function BlockedPeople({ people: initial }: { people: BlockedPerson[] }) {
  const router = useRouter();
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

  if (people.length === 0) return <p className="px-4 py-3.5 text-[15px] text-zinc-500">You haven&apos;t blocked anyone.</p>;
  return (
    <>
      {people.map((p) => (
        <div key={p.id} className="flex items-center gap-3 px-4 py-2.5">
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
        </div>
      ))}
      {error && (
        <p role="alert" className="px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </>
  );
}
