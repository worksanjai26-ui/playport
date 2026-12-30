"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { setBlocked } from "@/lib/blocked-chats";
import { MAX_REPORT_DETAILS, reasonsFor, type ReportKind, type ReportTargetType } from "@/lib/reports";

export interface ReasonAsk {
  kind: ReportKind;
  type: ReportTargetType;
  name: string;
  username?: string | null;
  conversationId?: string;
  /** What Block remembers them by (see blocked-chats). */
  blockKey?: string;
  /** The message being reported, sent along so the team can see it. */
  message?: string;
}

/**
 * Asks why before blocking or reporting. Nothing happens until a reason is picked
 * and the button at the bottom is tapped, so a stray tap can't report anyone.
 */
export function ReasonSheet({ ask, onClose, onNote }: { ask: ReasonAsk | null; onClose: () => void; onNote: (note: string) => void }) {
  // Keep the last question on screen while the sheet slides away.
  const [shown, setShown] = useState<ReasonAsk | null>(ask);
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (ask && ask !== shown) {
    setShown(ask);
    setReason(null);
    setDetails("");
    setError(null);
  }
  if (!shown) return null;
  const { kind, type, name, username, conversationId, blockKey, message } = shown;
  const about = message ? `Message: "${message.slice(0, 200)}"` : "";
  const blocking = kind === "BLOCK";

  async function send() {
    if (!reason || busy) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, username: username ?? undefined, conversationId, reason, details: [about, details.trim()].filter(Boolean).join("\n") }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    // Blocking always works, even if the reason couldn't be sent.
    if (blocking && blockKey) {
      setBlocked(blockKey, true);
      onNote(res?.ok ? `${name} is blocked` : `${name} is blocked, but your reason didn't send`);
      return onClose();
    }
    if (!res?.ok) return setError(data?.error ?? "That didn't send. Check your internet and try again.");
    onNote("Report sent. Our team will look at it.");
    onClose();
  }

  return (
    <BottomSheet
      open={ask !== null}
      onClose={onClose}
      title={blocking ? `Block ${name}?` : message ? "Report this message" : `Report ${name}`}
      footer={
        <>
          {error && (
            <p role="alert" className="mb-2 text-sm font-medium text-red-700">
              {error}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="lg" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" size="lg" disabled={!reason} loading={busy} onClick={send}>
              {blocking ? "Block" : "Send report"}
            </Button>
          </div>
        </>
      }
    >
      <p className="text-sm text-zinc-600">
        {blocking
          ? "You won't be able to chat until you unblock them. We won't tell them."
          : `Only the PlayPort team sees this. We won't tell ${type === "ARENA" ? "the arena" : type === "GROUP" ? "the group" : "them"}.`}
      </p>
      {message && <p className="mt-3 line-clamp-3 rounded-xl bg-zinc-100 px-3.5 py-2.5 text-sm text-black [overflow-wrap:anywhere]">{message}</p>}
      <fieldset className="mt-3">
        <legend className="mb-1 text-sm font-semibold text-black">{blocking ? "Why are you blocking them?" : "What's wrong?"}</legend>
        {reasonsFor(kind, type).map((r) => (
          <label key={r} className="-mx-2 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 text-[15px] text-black hover:bg-zinc-100">
            <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="h-5 w-5 shrink-0 accent-brand" />
            {r}
          </label>
        ))}
      </fieldset>
      {reason && (
        <div className="mt-2">
          <label htmlFor="reason-details" className="text-sm font-semibold text-black">
            Tell us more <span className="font-normal text-zinc-600">(optional)</span>
          </label>
          <textarea
            id="reason-details"
            rows={2}
            maxLength={MAX_REPORT_DETAILS - (about ? about.length + 1 : 0)}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="mt-1.5 w-full resize-none rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-base text-black outline-none focus:border-brand"
          />
        </div>
      )}
    </BottomSheet>
  );
}
