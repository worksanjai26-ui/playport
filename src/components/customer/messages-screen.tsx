"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  BellOff,
  Building2,
  CalendarCheck,
  Inbox,
  MailOpen,
  MessageCircle,
  Pin,
  PinOff,
  Search,
  SquarePen,
  Trash2,
} from "lucide-react";
import { InboxList } from "@/components/customer/inbox-list";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ChatConversation } from "@/components/customer/chat-conversation";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { UndoToast } from "@/components/ui/undo-toast";
import type { ConversationSummary, SocialUserProfile } from "@/types";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";

interface MessagesScreenProps {
  initialConversations: ConversationSummary[];
  discoverPlayers: SocialUserProfile[];
  initialTab?: "arena" | "direct";
}

const sheetItem =
  "flex min-h-12 w-full items-center gap-3.5 rounded-xl px-3 text-[15px] font-semibold text-black hover:bg-zinc-100 cursor-pointer";

export function MessagesScreen({
  initialConversations,
  discoverPlayers,
  initialTab = "arena",
}: MessagesScreenProps) {
  const [section, setSection] = useState<"arena" | "direct">(initialTab);
  const [conversations, setConversations] =
    useState<ConversationSummary[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(() => {
    const first = initialConversations.find(
      (c) => c.kind === (initialTab === "direct" ? "DIRECT" : "ARENA")
    );
    return first?.id ?? null;
  });
  const [mobileShowThread, setMobileShowThread] = useState(false);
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

  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const [pinned, setPinned] = useState<Set<string>>(() => new Set());
  const [muted, setMuted] = useState<Set<string>>(() => new Set());
  const [optionsFor, setOptionsFor] = useState<ConversationSummary | null>(null);
  const closeOptions = useCallback(() => setOptionsFor(null), []);

  function toggleIn(set: Set<string>, id: string) {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  }

  function runOption(action: "pin" | "mute" | "read" | "delete") {
    const conv = optionsFor;
    if (!conv) return;
    setOptionsFor(null);
    if (action === "pin") setPinned((p) => toggleIn(p, conv.id));
    if (action === "mute") setMuted((m) => toggleIn(m, conv.id));
    if (action === "read")
      setConversations((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, unread_count: c.unread_count > 0 ? 0 : 1 } : c))
      );
    // Let the sheet slide away first, then collapse the row.
    if (action === "delete") window.setTimeout(() => handleDeleteConversation(conv.id), 120);
  }

  // Pinned first, then newest; search matches names, usernames and message text.
  const sorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations
      .filter(
        (c) =>
          !q ||
          c.title.toLowerCase().includes(q) ||
          (c.participant_username ?? "").toLowerCase().includes(q) ||
          c.last_message_preview.toLowerCase().includes(q)
      )
      .sort(
        (a, b) =>
          Number(pinned.has(b.id)) - Number(pinned.has(a.id)) ||
          new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
      );
  }, [conversations, search, pinned]);
  const arenaChats = useMemo(() => sorted.filter((c) => c.kind === "ARENA"), [sorted]);
  const directChats = useMemo(() => sorted.filter((c) => c.kind === "DIRECT"), [sorted]);

  // "Active now" strip: players you can message in one tap.
  const activePlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return discoverPlayers.filter(
      (p) => !q || p.full_name.toLowerCase().includes(q) || p.username.toLowerCase().includes(q)
    );
  }, [discoverPlayers, search]);

  function openPlayer(player: SocialUserProfile) {
    const existing = conversations.find((c) => c.participant_id === player.id);
    if (existing) {
      setSection("direct");
      handleSelectConversation(existing.id);
    } else {
      setSection("direct");
      handleStartChatWithPlayer(player);
    }
  }


  const activeConversation =
    conversations.find((c) => c.id === activeId) ?? null;

  function switchSection(next: "arena" | "direct") {
    setSection(next);
    setMobileShowThread(false);
    const list = next === "arena" ? arenaChats : directChats;
    setActiveId(list[0]?.id ?? null);
  }

  function handleSelectConversation(id: string) {
    setActiveId(id);
    setMobileShowThread(true);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread_count: 0 } : c))
    );
  }

  function handleStartChatWithPlayer(player: SocialUserProfile) {
    const newConv: ConversationSummary = {
      id: `conv-dm-${player.id}`,
      kind: "DIRECT",
      title: player.full_name,
      subtitle: `@${player.username} • ${player.location}`,
      avatar_url: player.avatar_url,
      participant_id: player.id,
      participant_username: player.username,
      is_online: true,
      unread_count: 0,
      last_message_preview: "Start your conversation",
      last_message_at: new Date().toISOString(),
      messages: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveId(newConv.id);
    setMobileShowThread(true);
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
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                <Inbox className="h-3 w-3" />
                PlayPort Inbox
              </span>
              <h1 className="text-2xl font-bold text-black">Messages</h1>
            </div>
            <button
              type="button"
              onClick={() => searchRef.current?.focus()}
              aria-label="New message: search for a player"
              className="mt-4 flex h-11 w-11 items-center justify-center rounded-full text-black hover:bg-zinc-100 cursor-pointer"
            >
              <SquarePen className="h-6 w-6" strokeWidth={1.75} />
            </button>
          </div>

          {/* Search */}
          <label className="mt-3 flex h-11 items-center gap-2.5 rounded-xl bg-zinc-100 px-3.5 focus-within:ring-2 focus-within:ring-black">
            <Search className="h-[18px] w-[18px] shrink-0 text-zinc-600" />
            <span className="sr-only">Search chats and players</span>
            <input
              ref={searchRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[15px] text-black placeholder:text-zinc-600 outline-none"
            />
          </label>

          {/* Active now */}
          {activePlayers.length > 0 && (
            <ul aria-label="Players to message" className="-mx-4 mt-4 flex gap-4 overflow-x-auto no-scrollbar mask-scroll-x px-4 pb-1">
              {activePlayers.map((p) => (
                <li key={p.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => openPlayer(p)}
                    className="flex w-[72px] flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <span className="relative h-16 w-16">
                      <span className="relative block h-16 w-16 overflow-hidden rounded-full bg-zinc-200 ring-2 ring-brand ring-offset-2 ring-offset-background">
                        <Image src={p.avatar_url} alt="" fill sizes="64px" className="object-cover" />
                      </span>
                      <span className="absolute right-0.5 bottom-0.5 h-4 w-4 rounded-full bg-emerald-500 ring-[3px] ring-background" />
                    </span>
                    <span className="w-full truncate text-center text-xs text-black">{p.full_name.split(" ")[0]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Sections */}
          <GlideTabs
            ariaLabel="Message sections"
            className="mt-4"
            value={section}
            onChange={switchSection}
            items={[
              { key: "arena", label: "Arenas", icon: Building2, badge: arenaChats.reduce((n, c) => n + c.unread_count, 0) },
              { key: "direct", label: "Players", icon: MessageCircle, badge: directChats.reduce((n, c) => n + c.unread_count, 0) },
            ]}
          />
          <p id="inbox-hold-hint" className="mt-3 mb-1 text-xs text-zinc-600">
            <span className="md:hidden">Press and hold a chat for options.</span>
            <span className="hidden md:inline">Right-click a chat, or use its ••• button, for options.</span>
          </p>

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
              onSendMessage={handleSendMessage}
            />
          ) : (
            <div className="flex h-[460px] items-center justify-center rounded-3xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
              Select a conversation to view messages.
            </div>
          )}
        </div>
      </div>
      <BottomSheet open={optionsFor !== null} onClose={closeOptions} title={optionsFor?.title ?? "Chat options"}>
        {optionsFor && (
          <ul className="stagger-rows -mx-2 pb-2">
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
            <li>
              <button type="button" className={`${sheetItem} text-red-700`} onClick={() => runOption("delete")}>
                <Trash2 className="h-5 w-5" /> Delete chat
              </button>
            </li>
          </ul>
        )}
      </BottomSheet>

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
