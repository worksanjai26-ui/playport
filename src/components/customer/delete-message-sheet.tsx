"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/types";

/** Asks before a message goes: only for you, or (your own) for everyone in the chat. */
export function DeleteMessageSheet({
  message,
  onClose,
  onDeleteForMe,
  onDeleteForAll,
}: {
  message: ChatMessage | null;
  onClose: () => void;
  onDeleteForMe: (m: ChatMessage) => void;
  /** Returns what went wrong, or null. */
  onDeleteForAll: (m: ChatMessage) => Promise<string | null>;
}) {
  // Keep the last one on screen while the sheet slides away.
  const [shown, setShown] = useState(message);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (message && message !== shown) {
    setShown(message);
    setError(null);
  }
  if (!shown) return null;
  const mine = shown.sender_id === "self";

  async function forAll(m: ChatMessage) {
    setBusy(true);
    setError(null);
    const problem = await onDeleteForAll(m);
    setBusy(false);
    if (problem) setError(problem);
    else onClose();
  }

  const forMe = (
    <Button
      type="button"
      size="lg"
      variant={mine ? "outline" : "default"}
      disabled={busy}
      onClick={() => {
        onDeleteForMe(shown);
        onClose();
      }}
    >
      Delete for me
    </Button>
  );

  return (
    <BottomSheet
      open={message !== null}
      onClose={onClose}
      title="Delete this message?"
      footer={
        <>
          {error && (
            <p role="alert" className="mb-2 text-sm font-medium text-red-700">
              {error}
            </p>
          )}
          {mine ? (
            <div className="grid gap-2">
              <Button type="button" size="lg" loading={busy} onClick={() => forAll(shown)}>
                Delete for everyone
              </Button>
              {forMe}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" size="lg" onClick={onClose}>
                Cancel
              </Button>
              {forMe}
            </div>
          )}
        </>
      }
    >
      <p className="text-sm text-zinc-600">
        {mine
          ? "Delete it for everyone in this chat, or only for you on this device. This can't be undone."
          : "It disappears for you on this device. Others in the chat still have it."}
      </p>
    </BottomSheet>
  );
}
