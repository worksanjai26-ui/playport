"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  MessageCircle,
  BellOff,
  CalendarCheck,
  MailOpen,
  Pin,
  PinOff,
  Search,
  Ban,
  Flag,
  Trash2,
  UserRound,
} from "lucide-react";
import { InboxList } from "@/components/customer/inbox-list";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ChatConversation } from "@/components/customer/chat-conversation";
import { UndoToast } from "@/components/ui/undo-toast";
import type { ConversationSummary } from "@/types";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { setBlocked, useBlockedKeys } from "@/lib/blocked-chats";

interface MessagesScreenProps {
  initialConversations: ConversationSummary[];
  initialTab?: "arena" | "direct";
  /** Open (or start) a chat with this player, e.g. from "Message" on their profile. */
  openWith?: { id: string; username: string; name: string; avatarUrl: string } | null;
  /** Open this chat straight away (from the Messages search screen). */
  openChatId?: string | null;
}

const sheetItem =
  "flex min-h-12 w-full items-center gap-3.5 rounded-xl px-3 text-[15px] font-semibold text-black hover:bg-zinc-100 cursor-pointer";

export function MessagesScreen({
  initialConversations,
  initialTab = "direct",
  openWith = null,
  openChatId = null,
}: MessagesScreenProps) {
  // Their existing chat if there is one, otherwise a new empty one at the top.
  const [start] = useState(() => {
    const byId = openChatId ? initialConversations.find((c) => c.id === openChatId) : undefined;
    if (byId) return { list: initialConversations, id: byId.id as string | null };
    if (!openWith) return { list: initialConversations, id: null as string | null };
    const who = openWith.username.toLowerCase();
    const existing = initialConversations.find(
      (c) => c.kind === "DIRECT" && (c.participant_username ?? "").toLowerCase() === who
    );
    if (existing) return { list: initialConversations, id: existing.id };
    const fresh: ConversationSummary = {
      id: `new-${who}`,
      kind: "DIRECT",
      title: openWith.name,
      avatar_url: openWith.avatarUrl,
      participant_id: openWith.id,
      participant_username: openWith.username,
      unread_count: 0,
      last_message_preview: "Say hi",
      last_message_at: new Date().toISOString(),
      messages: [],
    };
    return { list: [fresh, ...initialConversations], id: fresh.id };
  });
  const [section, setSection] = useState<"arena" | "direct">(() => {
    const byId = openChatId ? initialConversations.find((c) => c.id === openChatId) : undefined;
    return byId ? (byId.kind === "ARENA" ? "arena" : "direct") : initialTab;
  });
  const [conversations, setConversations] =
    useState<ConversationSummary[]>(start.list);
  // Nothing opens by itself: a chat opens only when you pick it (or a link names one).
  const [activeId, setActiveId] = useState<string | null>(start.id ?? null);
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(start.id));
  const [collapsingId, setCollapsingId] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ conv: ConversationSummary; index: number } | null>(null);

  // Delete: the row collapses, then leaves the list; Undo puts it back where it was.
  function handleDeleteConversation(id: string) {
    const index = conversations.findIndex((c) => c.id === id);
    if (index < 0) return;
    const conv = conversations[index];
    setCollapsingId(id);
    setTimeout(() => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      setCollapsingId(null);
      setLastDeleted({ conv, index });
      if (activeId === id) {
        setActiveId(null);
        setMobileShowThread(false);
      }
    }, 220);
  }

  function undoDelete() {
    if (!lastDeleted) return;
    const { conv, index } = lastDeleted;
    setConversations((prev) => [...prev.slice(0, index), conv, ...prev.slice(index)]);
    setLastDeleted(null);
  }
  useHideBottomNav(mobileShowThread);

  const [pinned, setPinned] = useState<Set<string>>(() => new Set());
  const [muted, setMuted] = useState<Set<string>>(() => new Set());
  const [optionsFor, setOptionsFor] = useState<ConversationSummary | null>(null);
  // Blocked players, remembered on this device (keyed by username, or chat id for arenas).
  const blocked = new Set(useBlockedKeys());
  const [reporting, setReporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const closeOptions = useCallback(() => {
    setOptionsFor(null);
    setReporting(false);
  }, []);
  const blockKey = (c: ConversationSummary) => (c.participant_username ?? c.id).toLowerCase();

  function setBlockedFor(conv: ConversationSummary, on: boolean) {
    setBlocked(blockKey(conv), on);
    setNotice(on ? `${conv.title} is blocked` : `${conv.title} is unblocked`);
  }

  function toggleIn(set: Set<string>, id: string) {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }

  function runOption(action: "pin" | "mute" | "read" | "delete" | "block") {
    const conv = optionsFor;
    if (!conv) return;
    setOptionsFor(null);
    if (action === "block") setBlockedFor(conv, !blocked.has(blockKey(conv)));
    if (action === "pin") setPinned((p) => toggleIn(p, conv.id));
    if (action === "mute") setMuted((m) => toggleIn(m, conv.id));
    if (action === "read")
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, unread_count: c.unread_count > 0 ? 0 : 1 } : c))
      );
    // Let the sheet slide away first, then collapse the row.
    if (action === "delete") window.setTimeout(() => handleDeleteConversation(conv.id), 120);
  }

  // Pinned first, then newest. (Searching happens on its own screen, /messages/search.)
  const sorted = useMemo(
    () =>
      [...conversations].sort(
        (a, b) =>
          Number(pinned.has(b.id)) - Number(pinned.has(a.id)) ||
          new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
      ),
    [conversations, pinned]
  );
  const arenaChats = useMemo(() => sorted.filter((c) => c.kind === "ARENA"), [sorted]);
  const directChats = useMemo(() => sorted.filter((c) => c.kind === "DIRECT"), [sorted]);

  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;

  function switchSection(next: "arena" | "direct") {
    setSection(next);
    setMobileShowThread(false);
    setActiveId(null);
  }

  function handleSelectConversation(id: string) {
    setActiveId(id);
    setMobileShowThread(true);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c))
    );
  }

  async function handleSendMessage(
    conversationId: string,
    body: string,
    attachmentUrl?: string | null,
    attachmentType?: "IMAGE" | "VIDEO" | null
  ) {
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId,
        body,
        attachmentUrl,
        attachmentType,
      }),
    });
    const data = await res.json();

    const newMsg = data.message ?? {
      id: `msg-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: "self",
      sender_name: "You",
      body,
      attachment_url: attachmentUrl ?? null,
      attachment_type: attachmentType ?? null,
      is_read: true,
      created_at: new Date().toISOString(),
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              unread_count: 0,
              last_message_preview: body || "Shared media",
              last_message_at: newMsg.created_at,
              messages: [...c.messages, newMsg],
            }
          : c
      )
    );
  }

  const listed = section === "arena" ? arenaChats : directChats;
  const optionsUnread = (optionsFor && conversations.find((c) => c.id === optionsFor.id)?.unread_count) ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <div className={`md:col-span-5 ${mobileShowThread ? "hidden md:block" : "block"}`}>
          <h1 className="sr-only">Messages</h1>

          {/* Search opens its own screen: chats, players, arenas and message text. */}
          <Link
            href="/messages/search"
            className="flex h-11 items-center gap-2.5 rounded-xl border border-black/15 bg-white px-3.5 text-sm font-medium text-zinc-500"
          >
            <Search className="h-[18px] w-[18px] shrink-0 text-zinc-600" />
            <span className="truncate">Search chats, players, arenas</span>
          </Link>

          {/* Sections: the boxed switch, Messages (players) first. */}
          <GlideTabs
            ariaLabel="Message sections"
            className="mt-4 mb-2"
            value={section}
            onChange={switchSection}
            items={[
              { key: "direct", label: "Messages", icon: MessageCircle, badge: directChats.reduce((n, c) => n + c.unread_count, 0) },
              { key: "arena", label: "Arenas", icon: Building2, badge: arenaChats.reduce((n, c) => n + c.unread_count, 0) },
            ]}
          />

          <InboxList
            conversations={listed}
            activeId={activeId}
            pinned={pinned}
            muted={muted}
            collapsingId={collapsingId}
            onSelect={handleSelectConversation}
            onOptions={setOptionsFor}
          />
        </div>

        <div
          className={`md:col-span-7 ${
            mobileShowThread ? "block" : "hidden md:block"
          }`}
        >
          {activeConversation ? (
            <ChatConversation
              conversation={activeConversation}
              onBackMobile={() => setMobileShowThread(false)}
              onOptions={() => setOptionsFor(activeConversation)}
              blocked={blocked.has(blockKey(activeConversation))}
              onUnblock={() => setBlockedFor(activeConversation, false)}
              onSendMessage={handleSendMessage}
            />
          ) : (
            <div className="flex h-[min(660px,calc(100dvh-12rem))] min-h-[360px] flex-col items-center justify-center gap-2 rounded-3xl border border-black/10 bg-white p-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700">
                <MessageCircle className="h-7 w-7" />
              </span>
              <p className="text-base font-bold text-black">Pick a chat to read it</p>
              <p className="max-w-xs text-sm text-zinc-600">Your messages with players and arenas open here.</p>
            </div>
          )}
        </div>
      </div>
      <BottomSheet open={optionsFor !== null} onClose={closeOptions} title={optionsFor?.title ?? "Chat options"}>
        {optionsFor && reporting && (
          <div className="pb-2">
            <p className="mb-2 text-sm text-zinc-600">Why are you reporting this chat? We won&apos;t tell them.</p>
            <ul className="-mx-2">
              {["Spam or scam", "Harassment or bullying", "Fake account", "Something else"].map((reason) => (
                <li key={reason}>
                  <button
                    type="button"
                    className={sheetItem}
                    onClick={() => {
                      closeOptions();
                      setNotice("Thanks. Our team will review this chat.");
                    }}
                  >
                    {reason}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {optionsFor && !reporting && (
          <ul className="stagger-rows -mx-2 pb-2">
            {optionsFor.kind === "DIRECT" && optionsFor.participant_username && (
              <li>
                <Link
                  href={`/community/users/${encodeURIComponent(optionsFor.participant_username)}`}
                  className={sheetItem}
                  onClick={closeOptions}
                >
                  <UserRound className="h-5 w-5" /> View profile
                </Link>
              </li>
            )}
            <li>
              <button type="button" className={sheetItem} onClick={() => runOption("pin")}>
                {pinned.has(optionsFor.id) ? <PinOff className="h-5 w-5" /> : <Pin className="h-5 w-5" />}
                {pinned.has(optionsFor.id) ? "Unpin chat" : "Pin to top"}
              </button>
            </li>
            <li>
              <button type="button" className={sheetItem} onClick={() => runOption("mute")}>
                {muted.has(optionsFor.id) ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                {muted.has(optionsFor.id) ? "Unmute notifications" : "Mute notifications"}
              </button>
            </li>
            <li>
              <button type="button" className={sheetItem} onClick={() => runOption("read")}>
                <MailOpen className="h-5 w-5" />
                {optionsUnread > 0 ? "Mark as read" : "Mark as unread"}
              </button>
            </li>
            {optionsFor.kind === "ARENA" && optionsFor.venue_slug && (
              <li>
                <Link href={`/venues/${optionsFor.venue_slug}`} className={sheetItem} onClick={closeOptions}>
                  <CalendarCheck className="h-5 w-5" /> View arena
                </Link>
              </li>
            )}
            <li className="my-1 border-t border-black/5" aria-hidden />
            {optionsFor.kind === "DIRECT" && (
              <li>
                <button type="button" className={`${sheetItem} text-red-700`} onClick={() => runOption("block")}>
                  <Ban className="h-5 w-5" />
                  {blocked.has(blockKey(optionsFor)) ? "Unblock" : "Block"}
                </button>
              </li>
            )}
            <li>
              <button type="button" className={`${sheetItem} text-red-700`} onClick={() => setReporting(true)}>
                <Flag className="h-5 w-5" /> Report
              </button>
            </li>
            <li>
              <button type="button" className={`${sheetItem} text-red-700`} onClick={() => runOption("delete")}>
                <Trash2 className="h-5 w-5" /> Delete chat
              </button>
            </li>
          </ul>
        )}
      </BottomSheet>

      {notice && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-24 z-[80] mx-auto max-w-sm rounded-2xl bg-brand px-4 py-3 text-center text-sm font-semibold text-white shadow-lg"
          onAnimationEnd={() => setNotice(null)}
          style={{ animation: "pp-notice 2.6s ease forwards" }}
        >
          {notice}
        </div>
      )}

      {lastDeleted && (
        <UndoToast
          message={`Chat with ${lastDeleted.conv.title} deleted`}
          onUndo={undoDelete}
          onExpire={() => setLastDeleted(null)}
        />
      )}
    </div>
  );
}
