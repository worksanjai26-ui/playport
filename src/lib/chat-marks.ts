"use client";

import { deviceStore } from "@/lib/device-store";
import type { ConversationSummary } from "@/types";

/** What you did to the chats in your list, kept on this device: pinned, muted, read or marked unread. */
interface ChatMarks {
  pinned: string[];
  muted: string[];
  /** By chat: the time of the newest message you've read, or "unread" when you marked it so. */
  read: Record<string, string>;
}

const EMPTY: ChatMarks = { pinned: [], muted: [], read: {} };
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((id): id is string => typeof id === "string") : []);
const store = deviceStore<ChatMarks>("pp-chat-marks", EMPTY, (saved) => {
  const s = (saved ?? {}) as Partial<ChatMarks>;
  return { pinned: ids(s.pinned), muted: ids(s.muted), read: s.read && typeof s.read === "object" ? s.read : {} };
});

export const useChatMarks = store.use;

export function toggleChatMark(kind: "pinned" | "muted", id: string) {
  const marks = store.read();
  const list = marks[kind];
  store.write({ ...marks, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
}

export function setChatRead(id: string, upTo: string | "unread") {
  const marks = store.read();
  if (marks.read[id] !== upTo) store.write({ ...marks, read: { ...marks.read, [id]: upTo } });
}

export type UnreadChat = Pick<ConversationSummary, "id" | "unread_count" | "last_message_at">;

/** Unread messages in a chat, minus what you've read here since the page was loaded. */
export function unreadIn(chat: UnreadChat, marks: ChatMarks): number {
  const upTo = marks.read[chat.id];
  if (!upTo) return chat.unread_count;
  if (upTo === "unread") return Math.max(1, chat.unread_count);
  return new Date(upTo) >= new Date(chat.last_message_at) ? 0 : chat.unread_count;
}

/** The number on the Messages button. */
export function useUnreadTotal(chats: UnreadChat[]): number {
  const marks = store.use();
  return chats.reduce((n, c) => n + unreadIn(c, marks), 0);
}
