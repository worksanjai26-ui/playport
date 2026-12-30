import type { ChatMessage } from "@/types";

/** How long after sending you can still change a message. Migration 0018 uses the same limit. */
export const EDIT_MINUTES = 15;

/** Words can be edited for a while; voice messages, notes and photos without words can't. */
export function canEditMessage(m: Pick<ChatMessage, "body" | "created_at" | "attachment_type" | "is_note">, now: number) {
  return Boolean(m.body) && !m.is_note && m.attachment_type !== "AUDIO" && now - new Date(m.created_at).getTime() < EDIT_MINUTES * 60_000;
}
