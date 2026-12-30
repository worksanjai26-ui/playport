"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { ReportedItem } from "@/lib/safety";
import { formatDateIST, formatTimeIST } from "@/lib/utils";

/** Posts and comments that players reported: remove each one, or keep it. */
export function ReportedContent({ items: initial }: { items: ReportedItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  // Removing asks once more, in the same place.
  const [sureId, setSureId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function close(item: ReportedItem, remove: boolean) {
    setBusyId(item.id);
    setError(null);
    const res = await fetch("/api/admin/reported", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: item.type, id: item.id, remove }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusyId(null);
    setSureId(null);
    // Handled by another admin: it's done either way.
    if (!res?.ok && res?.status !== 404) return setError(data?.error ?? "That didn't work. Check your internet and try again.");
    setItems((list) => list.filter((i) => i.id !== item.id));
    router.refresh();
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="text-base font-bold text-black">Reported posts and comments</h2>
        <p className="mt-0.5 text-sm text-zinc-600">{items.length === 0 ? "Nothing waiting for you." : `${items.length} waiting for you. Most reported first.`}</p>
      </CardHeader>
      <CardContent>
        {error && (
          <p role="alert" className="pb-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        {items.length === 0 ? (
          <p className="text-sm text-zinc-600">When a player reports a post or a comment, it shows here.</p>
        ) : (
          <ul className="divide-y divide-black/5">
            {items.map((item) => {
              const what = item.type === "POST" ? "post" : "comment";
              const sure = sureId === item.id;
              return (
                <li key={item.id} className="flex flex-wrap items-start gap-3 py-4 first:pt-1 last:pb-0">
                  {item.photo_url && (
                    // A plain image: a reported photo can come from any address.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.photo_url} alt="The reported photo" className="h-16 w-16 shrink-0 rounded-md bg-zinc-100 object-cover" />
                  )}
                  <div className="min-w-0 flex-1 basis-60 text-sm">
                    <p className="font-semibold text-black">
                      <Badge variant="danger" className="mr-2">
                        {item.count === 1 ? "1 report" : `${item.count} reports`}
                      </Badge>
                      {item.author_name}&apos;s {what}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-black [overflow-wrap:anywhere]">{item.body}</p>
                    <p className="mt-1 text-zinc-700">{item.reasons.map((r) => (r.count > 1 ? `${r.reason} (${r.count})` : r.reason)).join(", ")}</p>
                    <p className="mt-1 text-xs text-zinc-600">
                      Last reported {formatDateIST(item.last_at)}, {formatTimeIST(item.last_at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" disabled={busyId !== null} onClick={() => (sure ? setSureId(null) : close(item, false))}>
                      {sure ? "Cancel" : "Keep"}
                    </Button>
                    <Button type="button" variant={sure ? "destructive" : "outline"} className={sure ? undefined : "text-red-700"} aria-label={sure ? undefined : `Remove ${item.author_name}'s ${what}`} loading={busyId === item.id && sure} disabled={busyId !== null} onClick={() => (sure ? close(item, true) : setSureId(item.id))}>
                      {sure ? "Yes, remove" : "Remove"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
