"use client";

import { useMemo, useState } from "react";
import { Building2, MessageCircle } from "lucide-react";
import { ArenaMessages } from "@/components/customer/arena-messages";
import { PersonalDMs } from "@/components/customer/personal-dms";
import { ChatConversation } from "@/components/customer/chat-conversation";
import { Badge } from "@/components/ui/badge";
import type { ConversationSummary, SocialUserProfile } from "@/types";

interface MessagesScreenProps {
  initialConversations: ConversationSummary[];
  discoverPlayers: SocialUserProfile[];
  initialTab?: "arena" | "direct";
}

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

  const arenaChats = useMemo(
    () => conversations.filter((c) => c.kind === "ARENA"),
    [conversations]
  );
  const directChats = useMemo(
    () => conversations.filter((c) => c.kind === "DIRECT"),
    [conversations]
  );

  const arenaUnread = arenaChats.reduce((s, c) => s + c.unread_count, 0);
  const directUnread = directChats.reduce((s, c) => s + c.unread_count, 0);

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="accent" className="mb-1.5">
            PlayPort Inbox
          </Badge>
          <h1 className="font-display text-3xl font-black uppercase tracking-normal text-[#09090B]">
            Messages
          </h1>
        </div>
      </div>

      {/* Strict Two-Section Messaging Switcher */}
      <div className="grid max-w-md grid-cols-2 gap-2 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => switchSection("arena")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            section === "arena"
              ? "bg-[#09090B] text-white"
              : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          <Building2
            className={`h-4 w-4 ${section === "arena" ? "text-[#FF5500]" : ""}`}
          />
          <span>Arena Messages</span>
          {arenaUnread > 0 && (
            <span className="rounded-full bg-[#FF5500] px-1.5 py-0.5 text-[10px] text-white tabular-nums">
              {arenaUnread}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => switchSection("direct")}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
            section === "direct"
              ? "bg-[#09090B] text-white"
              : "text-zinc-600 hover:bg-zinc-100"
          }`}
        >
          <MessageCircle
            className={`h-4 w-4 ${section === "direct" ? "text-[#FF5500]" : ""}`}
          />
          <span>Personal DMs</span>
          {directUnread > 0 && (
            <span className="rounded-full bg-[#FF5500] px-1.5 py-0.5 text-[10px] text-white tabular-nums">
              {directUnread}
            </span>
          )}
        </button>
      </div>

      {/* Responsive Split Inbox (Mobile Drill-Down / Desktop Two-Pane) */}
      <div className="grid gap-5 md:grid-cols-12">
        <div
          className={`md:col-span-5 ${
            mobileShowThread ? "hidden md:block" : "block"
          }`}
        >
          {section === "arena" ? (
            <ArenaMessages
              conversations={arenaChats}
              activeId={activeId}
              onSelect={handleSelectConversation}
            />
          ) : (
            <PersonalDMs
              conversations={directChats}
              discoverPlayers={discoverPlayers}
              activeId={activeId}
              onSelect={handleSelectConversation}
              onStartChatWithPlayer={handleStartChatWithPlayer}
            />
          )}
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
    </div>
  );
}
