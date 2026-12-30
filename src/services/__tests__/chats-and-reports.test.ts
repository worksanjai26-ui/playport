import { describe, expect, it } from "vitest";
import { isDeleted, withoutCleared } from "@/lib/cleared-chats";
import { canEditMessage } from "@/lib/edit-message";
import { withoutMessages } from "@/lib/hidden-messages";
import { reasonsFor } from "@/lib/reports";
import { reportSchema } from "@/lib/validations";
import type { ChatMessage, ConversationSummary } from "@/types";

const message = (id: string, at: string): ChatMessage => ({
  id, conversation_id: "c", sender_id: "x", sender_name: "X", body: id, is_read: false, created_at: at,
});
const chat = (messages: ChatMessage[]): ConversationSummary => ({
  id: "c", kind: "DIRECT", title: "X", avatar_url: "", unread_count: 2, last_message_preview: "b", last_message_at: "", messages,
});
const a = message("a", "2026-12-01T10:00:00Z");
const b = message("b", "2026-12-02T10:00:00Z");
const c = message("c", "2026-12-04T10:00:00Z");
const entry = { at: "2026-12-03T10:00:00Z", lastId: "b" };

describe("clearing a chat", () => {
  it("hides everything up to that moment and shows what comes after", () => {
    expect(withoutCleared(chat([a, b]), { c: entry })).toMatchObject({ messages: [], unread_count: 0, last_message_preview: "No messages" });
    expect(withoutCleared(chat([a, b, c]), { c: entry }).messages).toEqual([c]);
  });
  it("goes by time when the last message is gone", () => {
    expect(withoutCleared(chat([a, c]), { c: entry }).messages).toEqual([c]);
  });
  it("leaves other chats alone", () => {
    expect(withoutCleared(chat([a, b]), {}).messages).toHaveLength(2);
  });
  it("brings a deleted chat back when a new message arrives", () => {
    const gone = { c: { ...entry, deleted: true } };
    expect(isDeleted(withoutCleared(chat([a, b]), gone), gone)).toBe(true);
    expect(isDeleted(withoutCleared(chat([a, b, c]), gone), gone)).toBe(false);
  });
});

describe("reporting and blocking", () => {
  it("needs a reason and someone it is about", () => {
    expect(reportSchema.safeParse({ kind: "REPORT", username: "x", reason: "" }).success).toBe(false);
    expect(reportSchema.safeParse({ kind: "REPORT", reason: "Spam or scam" }).success).toBe(false);
    expect(reportSchema.safeParse({ kind: "BLOCK", username: "x", reason: "Spam or scam" }).success).toBe(true);
  });
  it("offers reasons that fit", () => {
    expect(reasonsFor("REPORT", "ARENA")).toContain("Wrong price or details");
    expect(reasonsFor("BLOCK", "PLAYER")).toContain("I don't know them");
  });
});

describe("deleting one message", () => {
  it("takes it out and shows the newest one left in the inbox", () => {
    expect(withoutMessages(chat([a, b]), ["b"])).toMatchObject({ messages: [a], last_message_preview: "a" });
    expect(withoutMessages(chat([a, b]), ["a"])).toMatchObject({ messages: [b], last_message_preview: "b" });
    expect(withoutMessages(chat([a]), ["a"]).last_message_preview).toBe("No messages");
  });
  it("changes nothing when the message isn't there", () => {
    const same = chat([a, b]);
    expect(withoutMessages(same, ["z"])).toBe(same);
  });
});

describe("editing a message", () => {
  const sent = new Date(a.created_at).getTime();
  it("works for 15 minutes, on words only", () => {
    expect(canEditMessage(a, sent + 14 * 60_000)).toBe(true);
    expect(canEditMessage(a, sent + 15 * 60_000)).toBe(false);
    expect(canEditMessage({ ...a, attachment_type: "AUDIO" }, sent)).toBe(false);
    expect(canEditMessage({ ...a, body: "", attachment_type: "IMAGE" }, sent)).toBe(false);
    expect(canEditMessage({ ...a, is_note: true }, sent)).toBe(false);
  });
});
