"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Search, UserPlus } from "lucide-react";
import type { ConversationSummary, SocialUserProfile } from "@/types";

interface PersonalDMsProps {
  conversations: ConversationSummary[];
  discoverPlayers: SocialUserProfile[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onStartChatWithPlayer: (player: SocialUserProfile) => void;
}

export function PersonalDMs({
  conversations,
  discoverPlayers,
  activeId,
  onSelect,
  onStartChatWithPlayer,
}: PersonalDMsProps) {
  const [search, setSearch] = useState("");

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.participant_username ?? "").toLowerCase().includes(q) ||
        c.last_message_preview.toLowerCase().includes(q)
    );
  }, [conversations, search]);

  const unchattedPlayers = useMemo(() => {
    const existingIds = new Set(conversations.map((c) => c.participant_id));
    const q = search.trim().toLowerCase();
    return discoverPlayers.filter(
      (p) =>
        !existingIds.has(p.id) &&
        (!q ||
          p.full_name.toLowerCase().includes(q) ||
          p.username.toLowerCase().includes(q))
    );
  }, [conversations, discoverPlayers, search]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search players or DMs..."
          className="h-10 w-full rounded-2xl border border-zinc-200 bg-white pl-9 pr-3 text-sm focus:border-[#FF5500] focus:outline-none"
        />
      </div>

      <div className="space-y-2">
        {filteredConversations.map((conv) => {
          const active = conv.id === activeId;
          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => onSelect(conv.id)}
              className={`flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                active
                  ? "border-[#FF5500] bg-[#09090B] text-white"
                  : "border-zinc-200 bg-white text-[#09090B] hover:border-[#FF5500]/60"
              }`}
            >
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-zinc-900">
                <Image
                  src={conv.avatar_url}
                  alt={conv.title}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
                {conv.is_online && (
                  <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-bold">{conv.title}</p>
                  <span className="shrink-0 text-[10px] text-zinc-400">
                    {new Intl.DateTimeFormat("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "Asia/Kolkata",
                    }).format(new Date(conv.last_message_at))}
                  </span>
                </div>
                <p
                  className={`text-[11px] font-medium ${
                    active ? "text-[#FF5500]" : "text-zinc-500"
                  }`}
                >
                  @{conv.participant_username ?? "athlete"}
                </p>
                <p
                  className={`mt-0.5 truncate text-xs ${
                    active ? "text-zinc-300" : "text-zinc-600"
                  }`}
                >
                  {conv.last_message_preview}
                </p>
              </div>

              {conv.unread_count > 0 && (
                <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#FF5500] px-1.5 text-[10px] font-bold text-white tabular-nums">
                  {conv.unread_count}
                </span>
              )}
            </button>
          );
        })}

        {unchattedPlayers.length > 0 && (
          <div className="pt-2">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              Start New Player Chat
            </p>
            <div className="space-y-2">
              {unchattedPlayers.map((player) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => onStartChatWithPlayer(player)}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white p-3 text-left hover:border-[#FF5500] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-zinc-900">
                      <Image
                        src={player.avatar_url}
                        alt={player.full_name}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#09090B]">
                        {player.full_name}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        @{player.username} • {player.location}
                      </p>
                    </div>
                  </div>
                  <UserPlus className="h-4 w-4 shrink-0 text-[#FF5500]" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
