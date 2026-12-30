"use client";

import { deviceStore } from "@/lib/device-store";
import { attachmentPreview } from "@/lib/voice";
import type { ChatMessage, ConversationSummary } from "@/types";

/** Messages you deleted for yourself, kept on this device. The others in the chat still have them. */
const store = deviceStore<string[]>("pp-hidden-messages", [], (saved) =>
  Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : []
);

export const useHiddenMessages = store.use;
export const hideMessage = (id: string) => store.write([...store.read().slice(-999), id]);

/** What a message says in one line: its words, or "Photo", "Voice message"... */
export const messagePreview = (m: ChatMessage) => m.body || attachmentPreview(m.attachment_type);

/** The chat without these messages, and the inbox line matching what's left. */
export function withoutMessages(chat: ConversationSummary, ids: string[]): ConversationSummary {
  const messages = chat.messages.filter((m) => !ids.includes(m.id));
  if (messages.length === chat.messages.length) return chat;
  const last = messages.at(-1);
  if (last?.id === chat.messages.at(-1)?.id) return { ...chat, messages };
  return { ...chat, messages, last_message_preview: last ? messagePreview(last) : "No messages" };
}
