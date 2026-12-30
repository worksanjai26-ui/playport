"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_NAME } from "@/lib/games";
import { sendGameAction } from "@/lib/games-api";
import type { ConversationSummary } from "@/types";

/** Any player in a game can rename its group chat. */
export function RenameChat({ chat, onClose, onRenamed }: { chat: ConversationSummary; onClose: () => void; onRenamed: (name: string) => void }) {
  const [name, setName] = useState(chat.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return setError("Type a name for the chat.");
    if (clean === chat.title) return onClose();
    setBusy(true);
    const result = await sendGameAction({ action: "RENAME", gameId: chat.game_id ?? "", name: clean });
    setBusy(false);
    if ("error" in result) return setError(result.error);
    onRenamed(clean);
  }

  return (
    <BottomSheet open onClose={onClose} title="Rename chat">
      <form onSubmit={save} className="space-y-3 pt-1 pb-1">
        <label htmlFor="chat-name" className="sr-only">
          Chat name
        </label>
        <Input id="chat-name" value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} className="h-12 text-base" />
        <p className="text-[13px] text-zinc-600">Everyone in the game sees this name.</p>
        {error && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Save name
        </Button>
      </form>
    </BottomSheet>
  );
}
