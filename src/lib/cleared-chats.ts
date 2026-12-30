"use client";

import { deviceStore } from "@/lib/device-store";
import type { ConversationSummary } from "@/types";

/**
 * Chats you cleared or deleted, kept on this device. Everything up to that moment is hidden from
 * you only; the other person still has it. A deleted chat comes back when a new message arrives.
 */
export interface ClearedChat {
  at: string;
  /** The newest message at the time. */
  lastId: string | null;
  /** Deleted: also gone from the list while it has nothing new. */
  deleted?: boolean;
}
export type ClearedChats = Record<string, ClearedChat>;

const EMPTY: ClearedChats = {};
const { read, write, use } = deviceStore<ClearedChats>("pp-cleared-chats", EMPTY, (saved) =>
  saved && typeof saved === "object" && !Array.isArray(saved) ? (saved as ClearedChats) : EMPTY
);

export const useClearedChats = use;

export function clearChat(chat: ConversationSummary, deleted = false) {
  const lastId = chat.messages.at(-1)?.id ?? null;
  write({ ...read(), [chat.id]: { at: new Date().toISOString(), lastId, deleted } });
}

/** Undo: back to how the chat was before (`before` is its earlier entry, if it had one). */
export function restoreChat(id: string, before?: ClearedChat) {
  const next = { ...read() };
  delete next[id];
  write(before ? { ...next, [id]: before } : next);
}

/** The chat without the messages you cleared. */
export function withoutCleared(chat: ConversationSummary, cleared: ClearedChats): ConversationSummary {
  const entry = cleared[chat.id];
  if (!entry) return chat;
  const last = entry.lastId ? chat.messages.findIndex((m) => m.id === entry.lastId) : -1;
  const messages = last >= 0 ? chat.messages.slice(last + 1) : chat.messages.filter((m) => m.created_at > entry.at);
  if (messages.length > 0) return { ...chat, messages };
  return { ...chat, messages, unread_count: 0, last_message_preview: "No messages" };
}

/** Deleted, and nothing new since. Pass a chat that has been through withoutCleared. */
export const isDeleted = (chat: ConversationSummary, cleared: ClearedChats) =>
  Boolean(cleared[chat.id]?.deleted) && chat.messages.length === 0;
