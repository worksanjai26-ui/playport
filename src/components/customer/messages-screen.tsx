"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  MessageCircle,
  BellOff,
  CalendarCheck,
  MailOpen,
  Pin,
  PinOff,
  Ban,
  Eraser,
  Flag,
  Trash2,
  UserRound,
  Users,
  Pencil,
} from "lucide-react";
import { RenameChat } from "@/components/customer/rename-chat";
import { DeleteMessageSheet } from "@/components/customer/delete-message-sheet";
import { InboxList } from "@/components/customer/inbox-list";
import { GlideTabs } from "@/components/ui/glide-tabs";
import { SearchButton } from "@/components/ui/search-bar";
import { ExpandMenu, menuRowClass, type MenuAnchor } from "@/components/ui/expand-menu";
import { ChatConversation } from "@/components/customer/chat-conversation";
import { UndoToast } from "@/components/ui/undo-toast";
import { attachmentPreview, type VoiceInfo } from "@/lib/voice";
import type { AttachmentType, ChatMessage, ConversationSummary, SocialUserProfile } from "@/types";
import { useHideBottomNav } from "@/hooks/use-hide-bottom-nav";
import { setBlocked, useBlockedKeys } from "@/lib/blocked-chats";
import { clearChat, isDeleted, restoreChat, useClearedChats, withoutCleared, type ClearedChat } from "@/lib/cleared-chats";
import { hideMessage, messagePreview, useHiddenMessages, withoutMessages } from "@/lib/hidden-messages";
import { startClosingSearch } from "@/lib/close-search";
import { goBack } from "@/lib/go-back";
import { MessagesSearchScreen } from "@/components/customer/messages-search-screen";
import { readPlace, setPlace, useRestorePlace } from "@/lib/place";
import { setChatRead, toggleChatMark, unreadIn, useChatMarks } from "@/lib/chat-marks";
import { noteEdited, noteSent, noteUnsent, withMyChats } from "@/lib/my-changes";
import { useTabHome } from "@/lib/tab-home";
import type { ReportKind } from "@/lib/reports";
import { ReasonSheet, type ReasonAsk } from "@/components/customer/reason-sheet";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";

interface MessagesScreenProps {
  initialConversations: ConversationSummary[];
  /** Your own profile photo, for the voice messages you send. */
  myPhoto?: string | null;
  myName?: string;
  initialTab?: "arena" | "direct";
  /** Open (or start) a chat with this player, e.g. from "Message" on their profile. */
  openWith?: { id: string; username: string; name: string; avatarUrl: string } | null;
  /** Open this chat straight away (from the Messages search screen). */
  openChatId?: string | null;
}

/** An empty chat with a player you haven't messaged yet. */
function freshChat(p: { id: string; username: string; name: string; avatarUrl: string }): ConversationSummary {
  return {
    id: `new-${p.username.toLowerCase()}`,
    kind: "DIRECT",
    title: p.name,
    avatar_url: p.avatarUrl,
    participant_id: p.id,
    participant_username: p.username,
    unread_count: 0,
    last_message_preview: "Say hi",
    last_message_at: new Date().toISOString(),
    messages: [],
  };
}

const chatWith = (list: ConversationSummary[], username: string) =>
  list.find((c) => c.kind === "DIRECT" && (c.participant_username ?? "").toLowerCase() === username.toLowerCase());

export function MessagesScreen({
  initialConversations: saved,
  myPhoto = null,
  myName,
  initialTab = "direct",
  openWith = null,
  openChatId = null,
}: MessagesScreenProps) {
  // Their existing chat if there is one, otherwise a new empty one at the top.
  const [start] = useState(() => {
    const initialConversations = withMyChats(saved, messagePreview);
    const byId = openWith ? undefined : initialConversations.find((c) => c.id === openChatId);
    if (byId) return { list: initialConversations, id: byId.id as string | null };
    if (!openWith) return { list: initialConversations, id: null as string | null };
    const existing = chatWith(initialConversations, openWith.username);
    if (existing) return { list: initialConversations, id: existing.id };
    const fresh = freshChat(openWith);
    return { list: [fresh, ...initialConversations], id: fresh.id };
  });
  const [section, setSection] = useState<"arena" | "direct">(() => {
    const byId = start.list.find((c) => c.id === start.id);
    return byId ? (byId.kind === "ARENA" ? "arena" : "direct") : initialTab;
  });
  const [conversations, setConversations] =
    useState<ConversationSummary[]>(start.list);
  // Nothing opens by itself: a chat opens only when you pick it (or a link names one).
  const [activeId, setActiveId] = useState<string | null>(start.id ?? null);
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(start.id));
  const [motion, setMotion] = useState<"in" | "out" | null>(null);
  // Came back from another page: the same list, and the chat that was open, if any.
  useRestorePlace(({ chat, tab }) => {
    if (tab === "arena" || tab === "direct") setSection(tab);
    const left = start.list.find((c) => c.id === chat);
    if (!left) return;
    setActiveId(left.id);
    setSection(left.kind === "ARENA" ? "arena" : "direct");
    setMobileShowThread(true);
  });
  const router = useRouter();
  const path = usePathname();
  function slideOut() {
    setMotion("out");
    window.setTimeout(() => {
      setMobileShowThread(false);
      setMotion(null);
    }, 280);
  }
  /** Back in a chat goes to wherever you opened it from: the list, or a profile, game or search. */
  function closeThread() {
    if (readPlace()?.chatOverList) window.history.back();
    else if ((openWith || openChatId) && window.history.length > 1) goBack(router, "/messages");
    else slideOut();
  }
  // The phone's own Back button closes the chat too, and Forward opens it again.
  useEffect(() => {
    const onPop = () => {
      if (window.location.pathname !== path) return;
      const chat = readPlace()?.chat;
      if (chat) {
        setActiveId(chat);
        setMobileShowThread(true);
      } else if (mobileShowThread) slideOut();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [path, mobileShowThread]);
  const [collapsingId, setCollapsingId] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{ id: string; title: string; before?: ClearedChat } | null>(null);
  // What you cleared or deleted is hidden on this device.
  const cleared = useClearedChats();
  const hidden = useHiddenMessages();
  const [deleting, setDeleting] = useState<ChatMessage | null>(null);
  const closeDeleting = useCallback(() => setDeleting(null), []);

  // Delete: the row collapses, then leaves the list; Undo puts it back.
  function handleDeleteConversation(conv: ConversationSummary) {
    setCollapsingId(conv.id);
    setTimeout(() => {
      clearChat(conv, true);
      setCollapsingId(null);
      setLastDeleted({ id: conv.id, title: conv.title, before: cleared[conv.id] });
      if (activeId === conv.id) {
        setActiveId(null);
        setMobileShowThread(false);
      }
    }, 220);
  }
  useHideBottomNav(mobileShowThread && motion !== "out");

  // Pinned, muted and read chats are remembered on this device.
  const marks = useChatMarks();
  const pinned = useMemo(() => new Set(marks.pinned), [marks]);
  const muted = useMemo(() => new Set(marks.muted), [marks]);
  // The chat menu grows out of the button (or held row) at `menuAnchor`; null closes it.
  const [optionsFor, setOptionsFor] = useState<ConversationSummary | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<MenuAnchor | null>(null);
  // Blocked players, remembered on this device (keyed by username, or chat id for arenas).
  const blocked = new Set(useBlockedKeys());
  const [asking, setAsking] = useState<ReasonAsk | null>(null);
  const closeAsking = useCallback(() => setAsking(null), []);
  const [clearing, setClearing] = useState<ConversationSummary | null>(null);
  const closeClearing = useCallback(() => setClearing(null), []);
  // The ••• inside a chat is about that chat; the one in the list (or holding a row) manages the list.
  const [menuFor, setMenuFor] = useState<"chat" | "list">("list");
  const [renaming, setRenaming] = useState<ConversationSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closeOptions = useCallback(() => setMenuAnchor(null), []);
  function openOptions(conv: ConversationSummary, button?: HTMLElement, from: "chat" | "list" = "list") {
    const el = button ?? document.querySelector(`[data-chat-row="${CSS.escape(conv.id)}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    // A held row: grow from its right end, level with its middle.
    const pad = button ? 0 : (r.height - 44) / 2;
    setMenuFor(from);
    setOptionsFor(conv);
    setMenuAnchor({ top: r.top + pad, bottom: r.bottom - pad, right: button ? r.right : r.right - 8 });
  }
  const blockKey = (c: ConversationSummary) => (c.participant_username ?? c.id).toLowerCase();

  function unblock(conv: ConversationSummary) {
    setBlocked(blockKey(conv), false);
    setNotice(`${conv.title} is unblocked`);
  }

  /** Block and Report ask for a reason first; nothing happens on the first tap. */
  function askReason(kind: ReportKind, conv: ConversationSummary, message?: string) {
    closeOptions();
    setAsking({
      kind,
      type: conv.kind === "DIRECT" ? "PLAYER" : conv.kind,
      name: conv.title,
      username: conv.participant_username,
      conversationId: conv.id,
      blockKey: blockKey(conv),
      message,
    });
  }

  async function deleteForAll(m: ChatMessage): Promise<string | null> {
    const res = await fetch(`/api/messages?id=${encodeURIComponent(m.id)}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return (await res?.json().catch(() => null))?.error ?? "That didn't delete. Check your internet and try again.";
    const chat = conversations.find((c) => c.id === m.conversation_id);
    if (chat) noteUnsent(chat, m.id);
    setConversations((prev) => prev.map((c) => (c.id === m.conversation_id ? withoutMessages(c, [m.id]) : c)));
    setNotice("Message deleted for everyone");
    return null;
  }

  async function editMessage(m: ChatMessage, body: string): Promise<string | null> {
    const res = await fetch("/api/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: m.id, body }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return data?.error ?? "That didn't save. Check your internet and try again.";
    const chat = conversations.find((c) => c.id === m.conversation_id);
    if (chat) noteEdited(chat, m.id, { body, edited_at: data.edited_at });
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== m.conversation_id) return c;
        const messages = c.messages.map((x) => (x.id === m.id ? { ...x, body, edited_at: data.edited_at } : x));
        return { ...c, messages, last_message_preview: messages.at(-1)?.id === m.id ? body : c.last_message_preview };
      })
    );
    return null;
  }

  function runOption(action: "pin" | "mute" | "read" | "delete") {
    const conv = optionsFor;
    if (!conv) return;
    closeOptions();
    if (action === "pin") toggleChatMark("pinned", conv.id);
    if (action === "mute") toggleChatMark("muted", conv.id);
    if (action === "read") setChatRead(conv.id, unreadIn(conv, marks) > 0 ? conv.last_message_at : "unread");
    // Let the menu close first, then collapse the row.
    if (action === "delete") window.setTimeout(() => handleDeleteConversation(conv), 120);
  }

  const visible = useMemo(() => conversations.map((c) => withoutMessages(withoutCleared({ ...c, unread_count: unreadIn(c, marks) }, cleared), hidden)), [conversations, cleared, hidden, marks]);
  // Pinned first, then newest. (Searching happens on its own screen, /messages/search.)
  const sorted = useMemo(
    () =>
      visible.filter((c) => !isDeleted(c, cleared)).sort(
        (a, b) =>
          Number(pinned.has(b.id)) - Number(pinned.has(a.id)) ||
          new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
      ),
    [visible, cleared, pinned]
  );
  const arenaChats = useMemo(() => sorted.filter((c) => c.kind === "ARENA"), [sorted]);
  const directChats = useMemo(() => sorted.filter((c) => c.kind !== "ARENA"), [sorted]);

  const activeConversation =
    visible.find((c) => c.id === activeId) ?? null;
  // An open chat is read, however it was opened.
  const readId = activeConversation?.id;
  const readUpTo = activeConversation?.last_message_at;
  useEffect(() => {
    if (readId && readUpTo) setChatRead(readId, readUpTo);
  }, [readId, readUpTo]);

  function switchSection(next: "arena" | "direct") {
    setSection(next);
    setMobileShowThread(false);
    setActiveId(null);
    setPlace({ tab: next, chat: undefined, chatOverList: undefined }, "replace");
  }
  // Laptops and tablets search in the list's own column, so the open chat stays where it is.
  const [searching, setSearching] = useState(false);
  useTabHome(() => {
    if (searching) closeSearch();
    if (section !== "direct" || activeId) switchSection("direct");
  });

  function handleSelectConversation(id: string) {
    // Phones: the chat covers the list, so it is a step of its own. Laptops show both side by side.
    if (window.matchMedia("(min-width: 768px)").matches) setPlace({ chat: id }, "replace");
    else setPlace({ chat: id, chatOverList: true }, "push");
    setActiveId(id);
    setMotion("in");
    setMobileShowThread(true);
  }

  const [players, setPlayers] = useState<SocialUserProfile[] | null>(null);
  function openSearch() {
    setSearching(true);
    if (players) return;
    // Who you could message. Without it, search still finds your chats and messages.
    fetch("/api/community?only=profiles")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setPlayers(data.profiles))
      .catch(() => {});
  }
  function closeSearch() {
    if (document.documentElement.dataset.nav === "search") return; // already closing
    setPlace({ q: undefined }, "replace");
    const closed = startClosingSearch();
    // Once the results have faded.
    window.setTimeout(() => {
      flushSync(() => setSearching(false));
      closed();
    }, 90);
  }
  function openFound(chat: ConversationSummary) {
    setSection(chat.kind === "ARENA" ? "arena" : "direct");
    setPlace({ tab: chat.kind === "ARENA" ? "arena" : "direct" }, "replace");
    handleSelectConversation(chat.id);
  }
  function openPlayer(p: SocialUserProfile) {
    const chat = chatWith(conversations, p.username);
    if (chat) return openFound(chat);
    const fresh = freshChat({ id: p.id, username: p.username, name: p.full_name, avatarUrl: p.avatar_url });
    setConversations((prev) => [fresh, ...prev]);
    openFound(fresh);
  }

  async function handleSendMessage(
    conversationId: string,
    body: string,
    attachmentUrl?: string | null,
    attachmentType?: AttachmentType | null,
    voice?: VoiceInfo,
    replyTo?: string | null
  ): Promise<string | null> {
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId,
        body,
        attachmentUrl,
        attachmentType,
        voice,
        replyTo,
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return data?.error ?? "That didn't send. Check your internet and try again.";

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      conversation_id: conversationId,
      body,
      attachment_url: attachmentUrl ?? null,
      attachment_type: attachmentType ?? null,
      voice_seconds: voice?.seconds,
      voice_bars: voice?.bars,
      reply_to: replyTo ?? null,
      is_read: true,
      created_at: new Date().toISOString(),
      ...data.message,
      // The database answers with your account id; on screen it's you.
      sender_id: "self",
      sender_name: "You",
    };
    const chat = conversations.find((c) => c.id === conversationId);
    if (chat) noteSent(chat, newMsg);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              unread_count: 0,
              last_message_preview: body || attachmentPreview(attachmentType),
              last_message_at: newMsg.created_at,
              messages: [...c.messages, newMsg],
            }
          : c
      )
    );
    return null;
  }

  const listed = section === "arena" ? arenaChats : directChats;
  const optionsUnread = (optionsFor && visible.find((c) => c.id === optionsFor.id)?.unread_count) ?? 0;

  const muteRow = optionsFor && (
    <li>
      <button type="button" className={menuRowClass} onClick={() => runOption("mute")}>
        {muted.has(optionsFor.id) ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
        {muted.has(optionsFor.id) ? "Unmute" : "Mute"}
      </button>
    </li>
  );

  return (
    <div className="messages-page mx-auto w-full max-w-7xl px-4 pt-1 pb-5 sm:px-6 lg:pt-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* Phones: stays in view until the chat has slid over it. */}
        <div className={`md:col-span-5 ${mobileShowThread ? "chat-covered" : ""}`}>
          <h1 className="sr-only">Messages</h1>

          {searching ? (
            <MessagesSearchScreen
              conversations={visible}
              profiles={players ?? []}
              panel={{ onOpenChat: openFound, onOpenPlayer: openPlayer, onClose: closeSearch }}
            />
          ) : (
          <>
          {/* Sections: the boxed switch, Messages (players) first. Search opens its own screen. */}
          <div className="mb-2 flex items-center gap-2.5">
            <GlideTabs
              ariaLabel="Message sections"
              className="min-w-0 flex-1"
              value={section}
              onChange={switchSection}
              items={[
                { key: "direct", label: "Messages", icon: MessageCircle, badge: directChats.reduce((n, c) => n + c.unread_count, 0) },
                { key: "arena", label: "Arenas", icon: Building2, badge: arenaChats.reduce((n, c) => n + c.unread_count, 0) },
              ]}
            />
            <SearchButton href="/messages/search" label="Search messages" onOpen={openSearch} />
          </div>

          <InboxList
            conversations={listed}
            activeId={activeId}
            pinned={pinned}
            muted={muted}
            collapsingId={collapsingId}
            onSelect={handleSelectConversation}
            onOptions={openOptions}
          />
          </>
          )}
        </div>

        <div
          className={`md:sticky md:top-[calc(var(--header-h,56px)+4px)] md:col-span-7 md:self-start lg:top-[calc(var(--header-h,56px)+20px)] ${
            mobileShowThread ? "block" : "hidden md:block"
          }`}
        >
          {activeConversation ? (
            <ChatConversation
              key={activeConversation.id}
              myPhoto={myPhoto}
              myName={myName}
              conversation={activeConversation}
              onBackMobile={closeThread}
              motion={motion}
              onOptions={(button) => openOptions(activeConversation, button, "chat")}
              optionsOpen={menuAnchor !== null}
              visible={mobileShowThread}
              blocked={blocked.has(blockKey(activeConversation))}
              onUnblock={() => unblock(activeConversation)}
              onSendMessage={handleSendMessage}
              onEditMessage={editMessage}
              onNote={setNotice}
              onDeleteMessage={setDeleting}
              onReportMessage={(m) =>
                askReason("REPORT", activeConversation, `${activeConversation.kind === "GROUP" ? `${m.sender_name}: ` : ""}${messagePreview(m)}`)
              }
            />
          ) : (
            <div className="flex h-(--chat-h) min-h-[360px] flex-col items-center justify-center gap-2 rounded-3xl border border-black/10 bg-white p-8 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100 text-zinc-700">
                <MessageCircle className="h-7 w-7" />
              </span>
              <p className="text-base font-bold text-black">Pick a chat to read it</p>
              <p className="max-w-xs text-sm text-zinc-600">Your messages with players and arenas open here.</p>
            </div>
          )}
        </div>
      </div>
      <ExpandMenu anchor={menuAnchor} onClose={closeOptions} label={`Options for ${optionsFor?.title ?? "this chat"}`}>
        {optionsFor && menuFor === "list" && (
          <ul>
            <li>
              <button type="button" className={menuRowClass} onClick={() => runOption("pin")}>
                {pinned.has(optionsFor.id) ? <PinOff className="h-5 w-5" /> : <Pin className="h-5 w-5" />}
                {pinned.has(optionsFor.id) ? "Unpin chat" : "Pin to top"}
              </button>
            </li>
            {muteRow}
            <li>
              <button type="button" className={menuRowClass} onClick={() => runOption("read")}>
                <MailOpen className="h-5 w-5" />
                {optionsUnread > 0 ? "Mark as read" : "Mark as unread"}
              </button>
            </li>
            {/* A game's chat goes away when you leave the game. */}
            {optionsFor.kind !== "GROUP" && (
              <>
                <li className="mx-3 my-1 border-t border-black/5" aria-hidden />
                <li>
                  <button type="button" className={`${menuRowClass} text-red-700`} onClick={() => runOption("delete")}>
                    <Trash2 className="h-5 w-5" /> Delete chat
                  </button>
                </li>
              </>
            )}
          </ul>
        )}
        {optionsFor && menuFor === "chat" && (
          <ul>
            {optionsFor.kind === "DIRECT" && optionsFor.participant_username && (
              <li>
                <Link
                  href={`/community/users/${encodeURIComponent(optionsFor.participant_username)}`}
                  className={menuRowClass}
                  onClick={closeOptions}
                >
                  <UserRound className="h-5 w-5" /> View profile
                </Link>
              </li>
            )}
            {optionsFor.kind === "ARENA" && optionsFor.venue_slug && (
              <li>
                <Link href={`/venues/${optionsFor.venue_slug}`} className={menuRowClass} onClick={closeOptions}>
                  <CalendarCheck className="h-5 w-5" /> View arena
                </Link>
              </li>
            )}
            {optionsFor.kind === "GROUP" && optionsFor.game_id && (
              <>
                <li>
                  <Link href={`/community/games/${optionsFor.game_id}`} className={menuRowClass} onClick={closeOptions}>
                    <Users className="h-5 w-5" /> View game
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    className={menuRowClass}
                    onClick={() => {
                      closeOptions();
                      setRenaming(optionsFor);
                    }}
                  >
                    <Pencil className="h-5 w-5" /> Rename chat
                  </button>
                </li>
              </>
            )}
            {muteRow}
            <li className="mx-3 my-1 border-t border-black/5" aria-hidden />
            <li>
              <button
                type="button"
                className={`${menuRowClass} text-red-700`}
                onClick={() => {
                  closeOptions();
                  setClearing(optionsFor);
                }}
              >
                <Eraser className="h-5 w-5" /> Clear chat
              </button>
            </li>
            {optionsFor.kind === "DIRECT" && (
              <li>
                <button
                  type="button"
                  className={`${menuRowClass} text-red-700`}
                  onClick={() => {
                    if (!blocked.has(blockKey(optionsFor))) return askReason("BLOCK", optionsFor);
                    closeOptions();
                    unblock(optionsFor);
                  }}
                >
                  <Ban className="h-5 w-5" />
                  {blocked.has(blockKey(optionsFor)) ? "Unblock" : "Block"}
                </button>
              </li>
            )}
            <li>
              <button type="button" className={`${menuRowClass} text-red-700`} onClick={() => askReason("REPORT", optionsFor)}>
                <Flag className="h-5 w-5" /> Report
              </button>
            </li>
          </ul>
        )}
      </ExpandMenu>

      <DeleteMessageSheet
        message={deleting}
        onClose={closeDeleting}
        onDeleteForMe={(m) => {
          hideMessage(m.id);
          setNotice("Message deleted for you");
        }}
        onDeleteForAll={deleteForAll}
      />

      <ReasonSheet ask={asking} onClose={closeAsking} onNote={setNotice} />

      <BottomSheet
        open={clearing !== null}
        onClose={closeClearing}
        title="Clear this chat?"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" size="lg" onClick={closeClearing}>
              Cancel
            </Button>
            <Button
              type="button"
              size="lg"
              onClick={() => {
                if (clearing) clearChat(clearing);
                closeClearing();
                setNotice("Chat cleared");
              }}
            >
              Clear chat
            </Button>
          </div>
        }
      >
        <p className="text-sm text-zinc-600">All messages here disappear for you on this device. Others in the chat still have them.</p>
      </BottomSheet>

      {renaming && (
        <RenameChat
          key={renaming.id}
          chat={renaming}
          onClose={() => setRenaming(null)}
          onRenamed={(title) => {
            setConversations((prev) => prev.map((c) => (c.id === renaming.id ? { ...c, title } : c)));
            setRenaming(null);
            setNotice("Chat renamed");
          }}
        />
      )}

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
          message={`Chat with ${lastDeleted.title} deleted`}
          onUndo={() => {
            restoreChat(lastDeleted.id, lastDeleted.before);
            setLastDeleted(null);
          }}
          onExpire={() => setLastDeleted(null)}
        />
      )}
    </div>
  );
}
