"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Check, Link2, Search, Send, Share2 } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { forgivingScore } from "@/lib/search/forgiving";

export interface ShareItem {
  /** Sheet title, e.g. "Share post". */
  title: string;
  /** Text other apps show with the link. */
  text?: string;
  /** PlayPort path, e.g. "/community?post=123". */
  path: string;
  /** Starts the message box filled in, e.g. an invite with a referral code. */
  message?: string;
}

interface ShareTarget {
  key: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
}

const optimizable = (url: string) => url.startsWith("/images/") || url.startsWith("https://images.unsplash.com/");

function Avatar({ person, picked }: { person: ShareTarget; picked: boolean }) {
  return (
    <span
      className={`relative flex h-16 w-16 items-center justify-center rounded-full transition-[box-shadow,transform] duration-200 ${
        picked ? "scale-95 shadow-[0_0_0_3px_#FF5500]" : ""
      }`}
    >
      <span className="relative h-full w-full overflow-hidden rounded-full bg-brand-tint">
        {person.avatarUrl ? (
          <Image src={person.avatarUrl} alt="" fill sizes="64px" unoptimized={!optimizable(person.avatarUrl)} className="object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-xl font-bold text-brand">
            {person.name.replace(/^@/, "").charAt(0).toUpperCase()}
          </span>
        )}
      </span>
      {picked && (
        <span className="animate-badge-pop absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white ring-2 ring-white">
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

/**
 * Share like Instagram: pick people you follow and send it to them in Messages,
 * or use "Share to other apps" and "Copy link" below to send the link anywhere else.
 */
export function ShareSheet({
  item,
  onClose,
  onNote,
}: {
  item: ShareItem | null;
  onClose: () => void;
  /** Short confirmation for the page to show, e.g. "Sent to 2 people". */
  onNote?: (text: string) => void;
}) {
  const [targets, setTargets] = useState<ShareTarget[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  // A fresh sheet each time it opens.
  const [openFor, setOpenFor] = useState<ShareItem | null>(null);
  if (item && item !== openFor) {
    setOpenFor(item);
    setQuery("");
    setPicked([]);
    setMessage(item.message ?? "");
    setSendError(null);
    setSent(false);
  }

  const open = Boolean(item);
  useEffect(() => {
    if (!open || targets) return;
    let cancelled = false;
    fetch("/api/share")
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (cancelled) return;
        if (!r.ok) setLoadError(data.error ?? "We couldn't load your people. Try again.");
        else setTargets(data.targets ?? []);
      })
      .catch(() => !cancelled && setLoadError("You seem to be offline. You can still copy the link."));
    return () => {
      cancelled = true;
    };
  }, [open, targets]);

  const shown = useMemo(() => {
    const list = targets ?? [];
    const q = query.trim();
    if (!q) return list;
    return list
      .map((t) => ({ t, s: Math.max(forgivingScore(q, t.name), forgivingScore(q, t.username ?? "")) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .map((r) => r.t);
  }, [targets, query]);

  const url = item && typeof window !== "undefined" ? `${window.location.origin}${item.path}` : "";

  function toggle(key: string) {
    setSendError(null);
    setPicked((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p, key]));
  }

  async function send() {
    if (!item || picked.length === 0) return;
    setSending(true);
    setSendError(null);
    try {
      const r = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targets: picked, path: item.path, note: message }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok && !data.sent) {
        setSendError(data.error ?? "We couldn't send it. Try again.");
        return;
      }
      const who = picked.length === 1 ? targets?.find((t) => t.key === picked[0])?.name ?? "1 person" : `${data.sent} people`;
      // The button shows "Sent" with a tick for a moment, then the sheet closes.
      setSent(true);
      window.setTimeout(() => {
        onNote?.(data.failed ? `Sent to ${data.sent}. ${data.failed} couldn't get it.` : `Sent to ${who}`);
        onClose();
      }, 850);
    } catch {
      setSendError("You seem to be offline. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  async function shareElsewhere() {
    if (!item) return;
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: item.title, text: item.text, url });
        onClose();
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    await copyLink();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      onNote?.("Link copied");
    } catch {
      onNote?.("Couldn't copy the link. Press and hold the address bar to copy it.");
    }
    onClose();
  }

  const count = picked.length;
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={item?.title ?? "Share"}
      footer={
        // Always here, so the main button never moves; it wakes up once someone is picked.
        <div className="space-y-2.5">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={500}
            placeholder="Add a message (optional)"
            aria-label="Message to send with it"
            className="h-11 w-full rounded-xl border border-black/10 bg-white px-3.5 text-base text-black placeholder:text-zinc-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
          {sendError && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {sendError}
            </p>
          )}
          <button
            type="button"
            onClick={send}
            // Stays off until at least one person is picked.
            disabled={count === 0 || sending || sent}
            aria-live="polite"
            className={`flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl text-base font-semibold text-white cursor-pointer disabled:cursor-default ${
              sent ? "bg-brand" : count === 0 ? "bg-zinc-200 text-zinc-500" : "bg-brand hover:bg-brand-hover"
            }`}
          >
            {sent ? (
              <span key="sent" className="animate-badge-pop inline-flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-brand">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                Sent
              </span>
            ) : (
              <>
                {/* While sending, the plane keeps taking off. */}
                <Send className={`optical-send h-4.5 w-4.5 ${sending ? "animate-plane-loop" : ""}`} />
                {sending ? "Sending…" : count > 1 ? `Send to ${count} people` : "Send"}
              </>
            )}
          </button>
        </div>
      }
    >
      <label className="flex h-11 items-center gap-2 rounded-full bg-zinc-100 px-3.5 focus-within:ring-2 focus-within:ring-brand">
        <Search className="h-4.5 w-4.5 shrink-0 text-zinc-500" />
        <span className="sr-only">Search people you follow</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search people you follow"
          className="w-full min-w-0 bg-transparent text-base text-black placeholder:text-zinc-500 outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </label>

      <div className="mt-4 min-h-[124px]">
        {loadError ? (
          <p className="py-6 text-center text-sm text-zinc-600">{loadError}</p>
        ) : !targets ? (
          <ul aria-label="Loading people" className="grid grid-cols-4 gap-x-2 gap-y-4">
            {Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex flex-col items-center gap-2">
                <span className="h-16 w-16 animate-pulse rounded-full bg-zinc-100" />
                <span className="h-3 w-12 animate-pulse rounded bg-zinc-100" />
              </li>
            ))}
          </ul>
        ) : shown.length === 0 ? (
          <p className="py-6 text-center text-sm text-zinc-600">
            {query.trim()
              ? `No one you follow matches “${query.trim()}”.`
              : "Follow players in Community and they show up here, so you can send posts straight to them."}
          </p>
        ) : (
          <ul className="grid max-h-[46dvh] grid-cols-4 gap-x-2 gap-y-4 overflow-y-auto pb-1">
            {shown.map((person) => {
              const isPicked = picked.includes(person.key);
              return (
                <li key={person.key}>
                  <button
                    type="button"
                    onClick={() => toggle(person.key)}
                    aria-pressed={isPicked}
                    aria-label={`${isPicked ? "Don't send to" : "Send to"} ${person.name}`}
                    className="flex w-full flex-col items-center gap-1.5 rounded-xl py-1 cursor-pointer"
                  >
                    <Avatar person={person} picked={isPicked} />
                    <span className={`line-clamp-2 w-full text-center text-xs leading-tight ${isPicked ? "font-semibold text-black" : "text-zinc-700"}`}>
                      {person.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-black/5 pt-4">
        <button
          type="button"
          onClick={shareElsewhere}
          className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-3 text-sm font-semibold text-black hover:bg-brand-tint cursor-pointer"
        >
          <Share2 className="h-4.5 w-4.5 text-zinc-500" />
          Share to other apps
        </button>
        <button
          type="button"
          onClick={copyLink}
          className="flex min-h-12 items-center justify-center gap-2 rounded-full border border-black/10 bg-white px-3 text-sm font-semibold text-black hover:bg-brand-tint cursor-pointer"
        >
          <Link2 className="h-4.5 w-4.5 text-zinc-500" />
          Copy link
        </button>
      </div>
    </BottomSheet>
  );
}
